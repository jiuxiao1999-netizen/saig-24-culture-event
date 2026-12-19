export function check(condition: unknown, message: string, status=400): asserts condition {
  if (!condition) throw Object.assign(new Error(message), {status})
}
const rules = /全国最|全网最低|史无前例|史上最|世界级|无敌|极致|100%|永久|万能|极品|巅峰|王牌|首选|最高级|最大|国家级|全国第一|世界第一|第一|顶级|绝对|唯一|最好|最佳|最强|最低|最优|最高|最|首屈一指|独家|顶尖|百分百|NO\.?1(?!\d)/gi
function normalize(value:string) {
  return value.normalize("NFKC").replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\ufeff]/g,"")
}
export function clean(value:string) {
  return normalize(value).replace(rules,"特色").replace(/(?:特色){2,}/g,"特色").trim()
}
export function adHits(body:any,includePlan:boolean){
  const values=[body.theme??body.title,body.location??body.venue,body.audience,body.style]
  if(includePlan && body.plan)for(const key of groups)values.push(...body.plan[key].flat())
  return values.reduce((n,v)=>n+(typeof v==="string"?normalize(v).match(rules)?.length??0:0),0)
}
export function safeText(v:unknown, max:number) {
  check(typeof v==="string" && v.trim() && v.length<=max,"请检查文字长度，内容不能为空")
  const t=clean(v)
  check(t && t.length<=max && !/\d{11}/.test(t),"请缩短内容并移除联系方式")
  return t
}
export function number(v:any,min:number,max:number) {
  check((typeof v==="number" || typeof v==="string" && v.trim()) && Number.isInteger(+v) && +v>=min && +v<=max,`请填写 ${min} 至 ${max} 的整数`)
  return +v
}
export const beijing=(time:number)=>new Date(time+28800000).toISOString().slice(0,16)
export const startMs=(e:any)=>Date.parse(e.start_time+":00+08:00")
export function fields(body:any,prev:any={}) {
  const start_time=body.start_time??body.time??prev.start_time
  check(typeof start_time==="string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(start_time) && Number.isFinite(startMs({start_time})) && beijing(startMs({start_time}))===start_time, "请输入有效的北京时间")
  return {
    theme:safeText(body.theme??body.title??prev.theme,40),
    location:safeText(body.location??body.venue??prev.location,50),
    start_time, capacity:number(body.capacity??prev.capacity,1,5000),
    budget_limit:number(body.budget_limit??body.budget??prev.budget_limit,0,10000000),
    audience:safeText(body.audience??prev.audience??"街坊与城市漫游者",32),
    style:safeText(body.style??prev.style??"人文纪实",24)
  }
}
export const defaults={
  theme:"黎黄陂路老建筑漫步与手绘沙龙",location:"江岸区 · 黎黄陂路街头博物馆",
  start_time:beijing(Date.now()+14*86400000).slice(0,10)+"T14:00",
  capacity:30,budget_limit:3000,audience:"建筑与手绘爱好者",style:"人文慢游"
}
const groups=["schedule","budget","materials","roles","risks","copy","highlights"]
const limits:Record<string,number[]>={schedule:[12,44,18],budget:[22,0],materials:[24,28,16],roles:[16,50],risks:[16,90],copy:[18,350],highlights:[40]}
export function validate(plan:any,e:any) {
  const out:any={}
  for(const key of groups){
    const rows=plan?.[key]
    check(Array.isArray(rows) && rows.length>=({risks:4,copy:4,highlights:3}[key]||1) && rows.length<=20,"策划表格不完整")
    out[key]=rows.map((row:any)=>{
      check(Array.isArray(row) && row.length===limits[key].length,"请检查策划行")
      return row.map((v:any,i:number)=>limits[key][i]?safeText(v,limits[key][i]):number(v,0,e.budget_limit))
    })
  }
  check(out.schedule.every(([t])=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)),"时间点格式应为 HH:mm")
  check(total(out)<=e.budget_limit,"预算超出上限，请调整细项")
  return out
}
export const total=(p:any)=>p.budget.reduce((s:number,r:any)=>s+r[1],0)
export function generate(e:any) {
  const n=e.capacity, teams=Math.ceil(n/10)
  const [walk,studio,end,tool]=/戏|剧|汉剧/.test(e.theme)?
    ["寻访戏台与后台行当","跟老师学一段水袖身段","分组亮相与唱段交流","戏曲折扇"]:
    /诗|灯|市集/.test(e.theme)?["沿江读诗与灯影寻迹","制作诗句纸灯","诗灯市集与即兴朗读","纸灯材料包"]:
    /画|绘|建筑|漫步/.test(e.theme)?["老建筑导览与街巷采风","速写示范与现场手绘","作品小展与围谈","速写本与铅笔"]:
    [e.theme.slice(0,20)+"主题导赏","分组创作与导师点评","成果交流与合影","主题互动包"]
  const kits:[RegExp,string,string][]=[
    [/摄影|胶片|相机/,"胶片相机与备用胶卷",`各 ${teams} 套`],
    [/摄影|胶片|相机/,"冲印相纸",`${2*n} 张`],
    [/咖啡/,"手冲咖啡器具与滤杯",`${teams} 套`],
    [/咖啡/,"咖啡豆与挂耳滤袋",`${n+teams} 份`],
    [/茶饮|茶艺|品茶/,"茶叶、茶具与品茗杯",`${teams} 套 / ${n} 杯`],
    [/手绘|速写|绘画/,"水彩画纸与画板",`${2*n} 张 / ${n} 块`],
    [/非遗|市集/,"非遗手作体验包",`${n+teams} 份`],
    [/戏|剧/,"汉剧脸谱卡与戏曲折扇",`${n} 套`],
    [/市集/,"摊位桌牌与展示架",`${teams} 套`],
    [/诗词|阅读|读书|朗诵/,"诗词选本与阅读批注卡",`${n} 套`],
    [/灯/,"纸灯材料包",`${n+teams} 套`]
  ]
  const materials=kits.filter(([pattern])=>pattern.test(e.theme)).map(([,item,qty])=>[item,qty,"周宁"])
  if(!materials.length)materials.push([tool,`${n+teams} 套（含备件）`,"周宁"])
  const time=(min:number)=>beijing(startMs(e)+min*60000).slice(11)
  const head=`《${e.theme}》`, when=e.start_time.replace("T"," "), info=`${when}，${e.location}。限 ${n} 人，扫码报名。`
  return validate({
    schedule:[[time(-30),"场地踏勘、布置签到台","统筹 · 林岚"],[time(0),"集合签到、分组与安全说明","接待 · 陈晓"],[time(15),walk,"导览 · 张然"],[time(65),"茶歇、清点人数与发放材料","后勤 · 李青"],[time(80),studio,"导师 · 周宁"],[time(145),end,"主持 · 林岚"],[time(175),"反馈收集、点名离场与清场","全体执行组"]],
    budget:["导师与讲解","场地及设备","活动物料","茶歇饮水","安全保障","宣传印刷"].map((name,i)=>[name,Math.floor(e.budget_limit*[30,22,18,10,8,7][i]/100)]),
    materials:[...materials,["路线卡与胸贴",`${n} 份`,"陈晓"],["饮水与垃圾袋",`${n+teams} 瓶 / ${teams} 卷`,"李青"],["急救包与队旗",`各 ${teams} 套`,"张然"],["签到二维码立牌","2 块","林岚"]],
    roles:[["统筹 · 林岚","提前两天确认场地与预算，开场前复核天气"],["接待 · 陈晓",`核销电子凭证，分 ${teams} 组，每组安排一名领队`],["导览 · 张然","提前踩线，标记过街点、洗手间与疏散口"],["导师 · 周宁","提前试做并分发材料，组织交流"],["后勤 · 李青","饮水补给、保管急救包，结束后清场"]],
    risks:[["天气","提前 24 小时复查预报。遇暴雨或雷电预警，林岚暂停户外环节并通知改期。"],["客流",`满 ${n} 人关闭入口。陈晓按每组 10 人错峰放行，转场逐组点名。`],["安全","张然在路口压队，远离机动车道和临水边缘。发生伤情立即停队并拨打 120。"],["场地备选","林岚提前确认附近社区文化室容量及档期，场地关闭时原集合点留人引导，未落实则延期。"]],
    copy:[["微信公众号",`${head}｜${e.style}。邀请${e.audience}相约武汉江岸，一起${walk}，再到${studio}，以${end}收尾。${info}请保存电子凭证。`],
    ["小红书",`武汉周末灵感 · ${head}，${walk}、${studio}，带着自己的作品回家！${info} #江岸漫游 #${e.style}`],
    ["朋友圈",`在江岸见！${head}，和${e.audience}一起${walk}。${info}`],["抖音",`镜头从${e.location}推近，看${studio}，再听现场故事。${head}，${when} 开场，${n} 个席位，扫码加入。`]],
    highlights:[[walk],[studio],[end]]
  },e)
}
export function summary(e:any,people:any[],queue:any[]) {
  const registered=people.length,checked_in=people.filter(p=>p.checked_at).length
  const rated=people.filter(p=>p.rating),sent=queue.filter(r=>r.status==="sent").length
  const pct=(a,b)=>b?+(a*100/b).toFixed(1):0
  const planned=total(e.plan)
  const spent=e.expenses?.reduce((s,v)=>s+v,0)??null
  const balance=e.budget_limit-(spent??planned)
  const costs=e.plan.budget.slice(0,6).map(([k,v],i)=>k+" ¥"+(e.expenses?.[i]??v))
  if(e.plan.budget.length>6) costs.push("其余科目合计 ¥"+e.plan.budget.slice(6).reduce((s,r,i)=>s+(e.expenses?.[6+i]??r[1]),0))
  const suggestions=[
    registered<e.capacity*0.8?"下期提前一周联动周边文化空间招募，核对报名进度。":"报名热度较高，下期设置候补席并分组错峰。",
    checked_in<registered*0.85?"会前两小时补充集合点照片，降低迟到和缺席。":"沿用分组签到，在转场时复核到场人数。",
    rated.length<checked_in/2?"散场前预留五分钟，请参与者扫码完成评价。":"根据匿名评价开展内部讨论，调整互动环节时长。"]
  const excerpts=rated.map(p=>p.excerpt).filter(Boolean).slice(0,3)
  const average_rating=rated.length?+(rated.reduce((s,p)=>s+p.rating,0)/rated.length).toFixed(1):null
  const checkin_rate=pct(checked_in,registered),delivery_rate=pct(sent,queue.length)
  const md=`# ${e.theme} · 活动小结

${e.start_time.replace("T"," ")} ｜ ${e.location}

- 报名 ${registered} 人，签到 ${checked_in} 人，签到率 ${checkin_rate}%
- 提醒送达率 ${delivery_rate}%（模拟已发 ${sent} / 全部 ${queue.length}）
- 平均评分 ${average_rating??"暂无"}（${rated.length} 份）

## 参与者反馈摘录
${excerpts.map(t=>"- "+t).join("\n")||"暂无可公开摘录"}

## 预算执行概览
额度 ¥${e.budget_limit}，已安排 ¥${planned}，${spent===null?"实支待登记，预计结余":"实支 ¥"+spent+"，结余"} ¥${balance}。

${spent===null?"计划分配":"实际支出"}　${costs.join(" ｜ ")}

## 下期建议
${suggestions.map((t,i)=>(i+1)+". "+t).join("\n")}`
  return {registered,checked_in,checkin_rate,delivery_rate,sent,reminders:queue.length,average_rating,excerpts,suggestions,planned,spent,balance,md}
}
