const path="public/events/"+location.pathname.split("/").pop()
const panel=$("#panel")
let eventInfo,ticket=""
async function refresh(){
  eventInfo=await api(path)
  intro(eventInfo,"",true)
}
async function start(){
  await refresh()
  panel.innerHTML=`<article><h2>活动亮点</h2><p>${eventInfo.highlights.map((t,i)=>`<span class="highlight"><strong>0${i+1}</strong>${html(t)}</span>`).join("")}</p><small>适合 ${html(eventInfo.audience)} · 活动约 3 小时</small></article>
  <article id="signup"></article>`
  form()
}
function form(){
  const e=eventInfo
  $("#signup").innerHTML=`${e.remaining?`<h2>预留席位</h2>
  <form id="register">
  <label>姓名或昵称<input name="name" placeholder="怎么称呼你" required maxlength="25"></label>
  <label>手机号<input name="phone" placeholder="11 位手机号" type="tel" required inputmode="numeric" pattern="1[3-9][0-9]{9}" maxlength="11"></label>
  <label>备注（选填）<input name="notes" maxlength="150" placeholder="如有无障碍需求，请告知"></label>
  <label class="consent"><input type="checkbox" name="consent_accepted" required>仅用于本次活动报名确认与会前提醒，活动结束后自动匿名化销毁，绝不用于其他商业用途</label>
  <button class="primary">确认报名</button>
  </form>`:`<h2>${e.closed?"活动已结束":"报名已满"}</h2>`}
  <button id="existing">已有凭证，签到或评价</button>`
  click("#existing",()=>credential())
  if(e.remaining)$("#register").onsubmit=guard(async ev=>{
    ev.preventDefault()
    const f=ev.target,data=Object.fromEntries(new FormData(f))
    data.consent_accepted=f.elements.consent_accepted.checked
    const res=await api(path+"/register","POST",data)
    ticket=res.ticket_code
    f.reset();credential()
    await refresh()
  })
}
function credential(){
  $("#signup").innerHTML=`<h2>${ticket?"报名成功":"我的电子凭证"}</h2>
    ${ticket?`<p>请截图保存电子凭证码，凭码签到与评价。</p><output>${ticket}</output>`:""}
    <label>电子凭证码<input id="ticket" maxlength="12" value="${ticket}" autocomplete="off"></label>
    <div id="check">${eventInfo.closed?"":'<button id="checkin" class="primary">现场签到</button>'}</div>
    <form id="feedback">
    <h3>活动评价</h3>
    <label>体验评分<select name="rating">${[5,4,3,2,1].map(n=>`<option value="${n}">${"★".repeat(n)}　${n} 星</option>`).join("")}</select></label>
    <label>反馈（选填，请勿填写联系方式）<textarea name="feedback" maxlength="300" placeholder="分享你的感受或改进建议"></textarea></label>
    <button>提交评价</button></form><button id="back">返回报名</button>`
  const code=()=>$("#ticket").value.trim()
  if(!eventInfo.closed)click("#checkin",async()=>{
    await api(path+"/checkin","POST",{ticket_code:code()})
    $("#check").innerHTML="<p>签到成功，欢迎参加！</p>"
  })
  $("#feedback").onsubmit=guard(async ev=>{
    ev.preventDefault()
    await api(path+"/feedback","POST",{...Object.fromEntries(new FormData(ev.target)),ticket_code:code()})
    ev.target.innerHTML="<h3>评价已记录，感谢参与！</h3>"
  })
  click("#back",async()=>{ticket="";await refresh();form()})
  $("#signup").scrollIntoView()
}
start().catch(err=>panel.textContent=err.message)
