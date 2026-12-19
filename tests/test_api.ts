import assert from "node:assert/strict"
import {Database} from "bun:sqlite"
import {isolated,origin} from "./fixture.mjs"
import {beijing} from "../backend/planner"

async function request(path:string,body?:any,status=200,method=body?"POST":"GET"){
  const res=await fetch(origin+"/api/"+path,{method,headers:{"content-type":"application/json"},body:JSON.stringify(body)})
  const raw=await res.text()
  assert.equal(res.status,status,path+" "+raw.slice(0,100))
  assert(!raw.includes("13900001234") && !raw.includes("1380000660") && !raw.includes("内部备注"))
  return res.headers.get("content-type")?.includes("json")?JSON.parse(raw):raw
}
await isolated(async({file,restart})=>{
  const h=await request("health")
  assert(h.ok && h.service==="saig-24-culture-event" && h.db_tables===7 && h.events_count===1 && h.persistence==="sqlite-wal")
  const seed=await request("events/1")
  assert.equal(seed.registered,8)
  assert.equal((await request("events/1/reminders")).length,24)
  const body={theme:"江岸最美第一顶级国家级绝对唯一全网最低漫步",location:"江岸区",start_time:beijing(Date.now()+86400000),budget_limit:1003,capacity:1,style:"水墨",audience:"家庭"}
  const phrase="全国最顶级第一无敌江岸非遗展"
  const created=await request("events",{...body,theme:phrase},201)
  const route="events/"+created.id
  const verify=async item=>{
    assert.equal(item.theme,"特色江岸非遗展")
    assert.equal(item.replaced,4)
    assert.equal(item.plan.copy.length,4)
    for(const result of [item,await request("public/events/"+item.slug),await request(route+"/poster.svg")])
      assert.doesNotMatch(JSON.stringify(result),/最|顶级|第一|无敌|特色特色|100%/)
  }
  await verify(created)
  created.plan.copy[0][1]=phrase
  await verify(await request(route,{plan:created.plan},200,"PATCH"))
  const words="无敌 史无前例 史上最 世界级 极致 百分百 100% 永久 万能 极品 巅峰 王牌 首选 最高级 最佳 最大 最强 最低".split(" ")
  created.plan.copy[0][1]=words.join("")
  const edited=await request(route,{plan:created.plan},200,"PATCH")
  assert.equal(edited.replaced,words.length)
  assert.equal(edited.plan.copy[0][1],"特色")
  const themed=await request(route,{theme:"汉口咸安坊民国胶片摄影与咖啡雅集"},200,"PATCH")
  assert.match(JSON.stringify(themed.plan.materials),/相机.*相纸.*手冲咖啡/)
  assert.doesNotMatch(JSON.stringify(themed.plan.materials),/主题互动包/)
  const e=await request(route+"/regenerate",body)
  assert(e.replaced>=7)
  assert(!/最|第一|顶级|国家级|绝对|唯一/.test(JSON.stringify(e)))
  assert.equal(e.plan.copy.length,4)
  assert.equal(e.plan.risks.length,4)
  const path="events/"+e.id,pub="public/events/"+e.slug
  for(const budget_limit of [0,1,7,99,1003]){
    const {plan}=await request(path+"/regenerate",{budget_limit})
    assert(plan.budget.reduce((s,r)=>s+r[1],0)<=budget_limit)
  }
  const plan=e.plan
  plan.schedule[0][1]="集合准备"
  plan.copy[0][1]="全国第一的顶级好活动"
  const saved=await request(path,{plan},200,"PATCH")
  assert(!saved.plan.copy[0][1].includes("第一"))
  plan.budget[0][1]=1003
  await request(path,{plan},400,"PATCH")
  const person={name:"林晓",phone:"13900001234",notes:"内部备注",consent_accepted:true}
  for(const value of [false,"true",1,undefined])await request(pub+"/register",{...person,consent_accepted:value},400)
  const {ticket_code,remaining}=await request(pub+"/register",person,201)
  assert(ticket_code && remaining===0)
  await request(pub+"/register",person,409)
  await request(pub+"/register",{...person,phone:"13900001235"},409)
  const before=await request(path+"/registrations")
  assert.equal(before[0].phone,"139****1234")
  assert(!JSON.stringify(before).includes(ticket_code))
  assert(!JSON.stringify(await request(pub)).includes("139****"))
  const reminders=await request(path+"/reminders")
  assert.equal(reminders.filter(r=>r.status==="pending").length,2)
  assert.equal((await request(path+"/reminders/send-due",{})).sent,2)
  assert.equal((await request(path+"/reminders/send-due",{})).sent,0)
  await request(pub+"/feedback",{ticket_code,rating:5},409)
  await request(pub+"/checkin",{ticket_code})
  await request(pub+"/checkin",{ticket_code})
  await request(pub+"/feedback",{ticket_code,rating:6},400)
  await request(pub+"/feedback",{ticket_code,rating:5,feedback:"讲解生动，13900001234 内部备注"})
  assert.equal((await request(path+"/summary",{})).spent,null)
  await request(path,{expenses:[1003,1,0,0,0,0]},400,"PATCH")
  await request(path,{expenses:[200,100,100,60,100,50]},200,"PATCH")
  const report=await request(path+"/summary",{})
  assert.deepEqual(await request(path+"/summary"),report)
  assert.equal(report.spent,610)
  assert.equal(report.balance,393)
  assert(report.registered===1 && report.checked_in===1 && report.average_rating===5 && report.delivery_rate===100 && report.excerpts[0]==="讲解生动")
  assert.equal(await request(path+"/summary.md"),report.md)
  console.log("PASS health, seed, budget, copy, privacy consent, ticket, capacity, reminders, feedback and summary")
  await restart()
  assert.equal((await request(path)).plan.schedule[0][1],"集合准备")
  assert.deepEqual(await request(path+"/summary",{}),report)
  assert.equal((await request("health")).events_count,2)
  assert.equal((await request("events/1/purge-privacy",{})).cancelled,16)
  assert.equal((await request(path+"/purge-privacy",{})).anonymized,1)
  await request(pub+"/register",person,409)
  await request(path+"/regenerate",{},409)
  assert((await request(path+"/audits")).some(r=>r.action==="purge"))
  assert.equal((await request(path+"/registrations"))[0].name,"已匿名参与者 #01")
  assert.equal((await request("events/1/reminders/send-due",{})).sent,0)
  const other=await request("events",body,201)
  await request("public/events/"+other.slug+"/register",person,201)
  const db=new Database(file)
  assert.equal(db.query("PRAGMA journal_mode").get().journal_mode,"wal")
  db.run("UPDATE events SET start_time='2020-01-01T00:00' WHERE id=?",other.id)
  db.close()
  await restart()
  const read=new Database(file,{readonly:true})
  assert.equal(read.query("SELECT count(*) n FROM registrations WHERE phone IS NOT NULL OR notes IS NOT NULL OR feedback IS NOT NULL OR name NOT LIKE '已匿名参与者 %'").get().n,0)
  assert.equal(read.query("SELECT count(*) n FROM reminders WHERE status='pending'").get().n,0)
  read.close()
  assert((await request("events/"+other.id+"/audits")).some(r=>r.action==="purge"))
  assert.equal((await request("events/1")).registered,8)
  console.log("PASS WAL, process restarts x2, edit persistence, manual and automatic irreversible purge, no duplicate seeds")
})

import {poster} from "../backend/poster"
for(const wide of [true,false]){
  for(const theme of ["汉口评书与非遗茶艺夜场","黎黄陂路老建筑漫步与手绘沙龙","文化".repeat(20)]){
    const svg=poster({theme,start_time:"2027-01-09T19:00",location:"武汉",capacity:40},"https://example.com/signup/test",0,wide)
    const heading=svg.split('<g letter-spacing="3">')[1].split('</g>')[0].replace(/<[^>]*>/g,"")
    assert.equal(heading,theme)
    assert.match(svg,/preserveAspectRatio="xMidYMid slice"/)
    assert.doesNotMatch(svg,/定位[：:]|亮点[：:]/)
  }
}
console.log("PASS full-bleed offline posters and unabridged titles")
