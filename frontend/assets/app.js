let dual=false
api("health").then(h=>{
 dual=h.ai_ready?.llm&&h.ai_ready?.image
 $(".subtitle").textContent=dual?"DeepSeek + Nano Banana 3 · 双 AI 就绪":"离线规则模式"
}).catch(()=>{})
let e,page="plan",template=0,wide=false,editing=false,revision=0
const labels={plan:"活动策划",copy:"宣传文案",poster:"海报工坊",people:"报名提醒",summary:"活动小结"}
const panel=$("#panel")
const base=()=>`events/${e.id}`
const link=()=>location.origin+"/signup/"+e.slug
const yen=n=>"¥"+Number(n).toLocaleString("zh-CN")
const btn=(id,title,primary=false)=>`<button id="${id}" class="${primary?"primary":""}">${title}</button>`
const row=(title,actions="")=>`<div class="row"><h2>${title}</h2><div class="actions">${actions}</div></div>`
const view=(title,body)=>`<article><h3>${title}</h3>${body}</article>`
async function load(id,tab="plan"){
  const list=await api("events")
  e=await api("events/"+(list.find(item=>item.id===Number(id))?.id||list.find(item=>item.id===1&&!item.purged_at)?.id||list[0].id))
  localStorage.setItem("moyi-event",e.id)
  $("#events").innerHTML=list.map(item=>`<option value="${item.id}" ${item.id===e.id?"selected":""}>${html(item.theme)}</option>`).join("")
  intro(e,`<div class="actions">${btn("invite",icon("qr")+"报名入口",true)}${e.purged_at?"":btn("editEvent",icon("edit")+"编辑活动")}</div>`)
  click("#invite",invite)
  if(!e.purged_at)click("#editEvent",()=>eventForm(true))
  await show(tab)
}
async function show(tab){
  page=tab;editing=false
  const run=++revision
  $("nav").innerHTML=Object.entries(labels).map(([id,name])=>`<button data-tab="${id}" aria-pressed="${tab===id}">${icon(id)}${name}</button>`).join("")
  $$("[data-tab]").forEach(b=>b.onclick=guard(()=>show(b.dataset.tab)))
  if(tab==="plan")plan()
  if(tab==="copy")copyPanel()
  if(tab==="poster")poster()
  if(tab==="people")await people(run)
  if(tab==="summary")await summary(run)
}
async function copy(text){
  try{await navigator.clipboard.writeText(text);toast("已复制")}
  catch{dialog("请手动复制",`<textarea readonly>${html(text)}</textarea>`);$("textarea").select()}
}
function invite(){
  dialog("活动报名入口",`<div class="center"><img class="qr" alt="报名二维码" src="/api/${base()}/qr.svg"><p>${html(link())}</p>
  <div class="actions"><a class="button primary" target="_blank" rel="noopener" href="${html(link())}">打开报名页</a>${btn("copyLink","复制链接")}<a class="button" download="signup.svg" href="/api/${base()}/qr.svg">下载二维码</a></div>
  <p class="hint">${["localhost","127.0.0.1"].includes(location.hostname)?"当前为本机地址。手机跨设备扫码需使用可访问的主机地址。":"扫码查看时间、地点并领取电子凭证。"}</p></div>`)
  click("#copyLink",()=>copy(link()))
}
function eventForm(edit){
  const date=new Date(Date.now()+8*86400000+28800000).toISOString().slice(0,10)
  const samples=[
    ["吉庆街非遗汉剧夜游体验","江岸区 · 吉庆民俗街","戏曲爱好者","汉韵夜游",40,4200,"18:30"],
    ["汉口江滩长江诗词灯影市集","江岸区 · 汉口江滩一期","亲子家庭","诗意国风",60,6000,"18:00"]]
  const formFields=[["theme","活动主题","text",40],["location","集合地点","text",50],["start_time","开始时间（北京）","datetime-local"],["capacity","人数上限","number",5000],["budget_limit","预算上限（元）","number",10000000],["audience","受众","text",32],["style","策划风格","text",24]]
  dialog(edit?"编辑活动":"新建活动",`${edit?"":`<p>一键填入体验主题</p><div class="actions">${samples.map(([name],i)=>btn("sample"+i,name)).join("")}</div>`}
  <form id="eventForm" class="fields">${formFields.map(([k,label,type,max])=>`<label>${label}<input required name="${k}" type="${type}" ${type==="number"?`min="${k==="capacity"?1:0}" max="${max}"`:max?`maxlength="${max}"`:""} value="${html(edit?e[k]:({start_time:date+"T14:00",capacity:30,budget_limit:3000,audience:"城市漫游者",style:"人文慢游"}[k]||""))}"></label>`).join("")}
  <p class="hint">活动时长 3 小时，到期自动匿名化。${edit?"保存将重新生成策划与文案，覆盖手动微调。":""}</p>
  <button class="primary">${edit?"保存并重新生成":"生成策划案"}</button></form>`)
  const f=$("#eventForm")
  if(!edit)samples.forEach(([theme,location,audience,style,capacity,budget_limit,time],i)=>click("#sample"+i,()=>{
    for(const [k,v] of Object.entries({theme,location,audience,style,capacity,budget_limit,start_time:date+"T"+time}))f.elements[k].value=v
  }))
  f.onsubmit=guard(async ev=>{
    ev.preventDefault()
    const button=f.querySelector("button"),before=button.textContent
    button.disabled=true
    button.textContent=dual?"正在由 DeepSeek 定制方案…":"正在生成…"
    let saved
    try{saved=await api(edit?base()+"/regenerate":"events","POST",Object.fromEntries(new FormData(f)))}finally{button.disabled=false;button.textContent=before}
    $("dialog").close()
    template=/诗|灯/.test(saved.theme)?2:0
    await load(saved.id)
    toast(saved.replaced?`已替换 ${saved.replaced} 处宣传用语`:saved.ai_engine==="deepseek-chat"?"DeepSeek 定制方案已保存":"离线规则方案已保存")
  })
}
const titles={schedule:"执行时间表",budget:"预算分配",materials:"物料清单",roles:"人员分工",risks:"风险预案",highlights:"活动亮点",copy:"宣传文案"}
function editor(key,i,j,v){
  return `<input data-cell="${key}:${i}:${j}" aria-label="${titles[key]} 第${i+1}行第${j+1}列" value="${html(v)}" type="${key==="budget"&&j===1?"number":"text"}">`
}
function cell(key,i,j,v){return editing?editor(key,i,j,v):html(v)}
function editActions(){
  if(e.purged_at)return ""
  return editing?btn("cancel","取消")+btn("save","保存修改",true):btn("adjust",icon("edit")+"在线微调")
}
function wireEdit(draw){
  if(e.purged_at)return
  if(!editing)return click("#adjust",()=>{editing=true;draw()})
  click("#cancel",()=>{editing=false;draw()})
  click("#save",async()=>{
    const plan=structuredClone(e.plan)
    $$("[data-cell]").forEach(el=>{
      const [k,i,j]=el.dataset.cell.split(":")
      plan[k][i][j]=el.value
    })
    e=await api(base(),"PATCH",{plan})
    editing=false;draw()
    toast(e.replaced?`已保存，替换 ${e.replaced} 处宣传用语`:"修改已保存")
  })
}
function plan(){
  const p=e.plan,limit=e.budget_limit,total=p.budget.reduce((s,r)=>s+r[1],0)
  const colors=["#b83b2a","#235574","#d39648","#57938a","#866384","#99a6b2"]
  const pct=n=>limit?+(100*n/limit).toFixed(1):0
  let n=0
  const gradient=p.budget.map(([,v],i)=>`${colors[i%6]} ${pct(n)}% ${pct(n+=v)}%`).join(",")
  const schedule=`<article><div class="row"><h2>执行时间表</h2>${editActions()}</div>
    <div class="timeline ${editing?"editing":""}">${p.schedule.map((r,i)=>`<div><strong>${cell("schedule",i,0,r[0])}</strong><b></b><span>${cell("schedule",i,1,r[1])}</span><small>${cell("schedule",i,2,r[2])}</small></div>`).join("")}</div></article>`
  const budget=`<article>${row("预算分配",`<span>上限 ${yen(limit)}</span>`)}
    <div class="money"><div class="donut" style="background:conic-gradient(${gradient},var(--line) 0)"><div><small>已安排</small><strong>${yen(total)}</strong></div></div>
    <div class="legend">${p.budget.map(([k,v],i)=>`<div><i style="background:${colors[i%6]}"></i><span>${cell("budget",i,0,k)}</span><strong>${editing?editor("budget",i,1,v):yen(v)}</strong><small>${pct(v)}%</small></div>`).join("")}</div></div>
    <div class="balance">预算结余 <strong>${yen(limit-total)}</strong></div></article>`
  panel.innerHTML=`<div class="grid ${editing?"editing":""}">${schedule}${budget}
    ${["materials","roles","risks","highlights"].map(key=>view(titles[key],p[key].map((r,i)=>`<div class="item">${r.map((v,j)=>`<span>${cell(key,i,j,v)}</span>`).join("")}</div>`).join(""))).join("")}</div>`
  wireEdit(plan)
}
function copyPanel(){
  panel.innerHTML=row("四平台宣传文案",editActions())+
    `<p class="hint">已检查宣传极限词，最近一次保存替换 ${e.replaced} 处。发布前请核实事实与适用场景。</p>
    <div class="grid">${e.plan.copy.map(([k,v],i)=>view(html(k),editing?`<textarea aria-label="${html(k)}" data-cell="copy:${i}:1">${html(v)}</textarea>`:`<p>${html(v)}</p>${btn("copy"+i,"复制文案")}`)).join("")}</div>`
  wireEdit(copyPanel)
  if(!editing)e.plan.copy.forEach((r,i)=>click("#copy"+i,()=>copy(r[1])))
}
function poster(){
  const src=`/api/${base()}/poster.svg?template=${template}&orientation=${wide?"landscape":"portrait"}`
  panel.innerHTML=`<div class="studio"><article>
   <h2>海报工坊</h2><p class="hint" id="drawing">${dual?"正在用 Nano Banana 3 绘制主视觉海报…":"正在排版…"}</p><h4>选用画风</h4>
   ${["美术馆特展 · 东方雅韵","汉口复古 · 胶片电影","新中式摩登 · 艺术季"].map((title,i)=>`<button class="swatch" aria-pressed="${i===template}" data-t="${i}"><img src="/assets/${i}.jpg" alt="">${title}</button>`).join("")}
   <h4>画幅</h4><div class="actions"><button id="v" aria-pressed="${!wide}">竖版 1080×1920</button><button id="h" aria-pressed="${wide}">横版 1200×675</button></div>
   <h4>导出高清海报</h4><div class="actions">${btn("png",icon("down")+"下载 PNG",true)}<a class="button" download="moyi.svg" href="${src}">${icon("down")}下载 SVG</a></div>
   <p class="hint">二维码指向本活动报名页。AI 辅助生成 · 仅用于本次活动宣传</p></article>
   <div class="preview"><img alt="海报预览" id="proof" src="${src}"></div></div>`
  const drawing=$("#drawing");$("#proof").decode().then(()=>drawing.hidden=true).catch(()=>drawing.textContent="加载失败，请重新选择画风")
  $$("[data-t]").forEach(el=>el.onclick=()=>{template=+el.dataset.t;poster()})
  click("#v",()=>{wide=false;poster()})
  click("#h",()=>{wide=true;poster()})
  click("#png",async()=>{
    const img=$("#proof")
    await img.decode()
    const c=document.createElement("canvas")
    c.width=img.naturalWidth;c.height=img.naturalHeight
    c.getContext("2d").drawImage(img,0,0)
    const a=document.createElement("a")
    a.download="moyi.png";a.href=c.toDataURL();a.click()
  })
}
function stamp(v){
  if(!v)return ""
  return new Date(v.endsWith("Z")?v:v.replace(" ","T")+"Z").toLocaleString("zh-CN",{timeZone:"Asia/Shanghai",hour12:false})
}
async function people(run){
  const [data,queue,logs,now]=await Promise.all(["/registrations","/reminders","/audits",""].map(s=>api(base()+s)))
  if(run!==revision)return
  if(now.registered!==e.registered||now.purged_at!==e.purged_at)return load(e.id,"people")
  const pending=queue.filter(r=>r.status==="pending").length
  const status={pending:"待发",sent:"已发",cancelled:"已取消"}
  panel.innerHTML=row(`报名名单（${data.length}）`,btn("refresh","刷新名单")+(pending?btn("send","发送会前提醒",true):""))+
  `<p class="hint">凭证签到 ${data.filter(p=>p.checked_at).length} 人 · 待发 ${pending} 条。提醒为本地模拟，一键提前执行全部待发任务。</p>
  <div class="grid">${view("参与者",data.map(p=>`<div class="item"><span>${html(p.name)}</span><span>${p.phone}</span><span>${p.checked_at?"已签到":"未签到"} ${p.rating?"· "+p.rating+" 星":""}</span></div>`).join("")||"还没有人报名")}
  ${view("三阶段提醒",`<div class="queue">${queue.map(r=>`<div class="item"><span>${r.phone}</span><span>${r.stage==="confirmation"?"报名确认":"会前 "+r.stage}<small>${stamp(r.sent_at||r.due_at)}</small></span><span>${status[r.status]}</span></div>`).join("")||"暂无提醒"}</div>`)}</div>
  <article class="privacy">${row("活动隐私",e.purged_at?"已匿名化":btn("purge","活动结束 · 一键销毁报名隐私数据"))}
  <p>仅限本次报名与提醒，活动结束时间为 ${stamp(e.ends_at)}（北京时间），到期自动匿名化。</p>
  <details><summary>合规审计记录（${logs.length}）</summary>${logs.map(r=>`<p>${stamp(r.created_at)}　${html(r.detail)}</p>`).join("")}</details></article>`
  click("#refresh",()=>load(e.id,"people"))
  if(pending)click("#send",async()=>{
    const res=await api(base()+"/reminders/send-due","POST",{})
    await show("people");toast(`已模拟发送 ${res.sent} 条提醒`)
  })
  if(!e.purged_at)click("#purge",()=>{
    dialog("确认结束并匿名化？",`<p>将永久清除本活动联系方式、备注和反馈原文，匿名化姓名，取消待发提醒并关闭报名。此操作无法撤销。</p>${btn("confirm","确认销毁",true)}`)
    click("#confirm",async()=>{
      await api(base()+"/purge-privacy","POST",{})
      $("dialog").close()
      await load(e.id,"people");toast("已完成匿名化")
    })
  })
}
async function summary(run){
  const report=await api(base()+"/summary","POST",{})
  if(run!==revision)return
  panel.innerHTML=row("一页活动小结",btn("costs","登记实支")+btn("sync","重新生成")+`<a class="button" href="/api/${base()}/summary.md" download>导出 Markdown</a>`+btn("print","打印 A4",true))+
    `<article id="sheet">${report.md.split("\n").filter(Boolean).map(line=>{
      const tag=line.startsWith("# ")?"h2":line.startsWith("## ")?"h3":"p"
      return `<${tag}>${html(line.replace(/^#+ /,""))}</${tag}>`
    }).join("")}</article>`
  click("#costs",()=>{
    dialog("登记活动实支",`<form id="expenses"><p>逐项填写实际支出（元），未支出的科目填 0。</p>
      ${e.plan.budget.map(([k,v],i)=>`<label class="item">${html(k)}（计划 ${yen(v)}）<input type="number" min="0" max="${e.budget_limit}" required value="${e.expenses?.[i]??""}"></label>`).join("")}
      <button class="primary">保存实支</button></form>`)
    $("#expenses").onsubmit=guard(async ev=>{
      ev.preventDefault()
      e=await api(base(),"PATCH",{expenses:$$('#expenses input').map(i=>Number(i.value))})
      $("dialog").close()
      await show("summary")
    })
  })
  click("#print",()=>window.print())
  click("#sync",()=>show("summary"))
}
click("#create",()=>eventForm(false))
$("#events").onchange=guard(ev=>load(ev.target.value))
load(localStorage.getItem("moyi-event")).catch(err=>panel.textContent=err.message)
