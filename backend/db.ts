import {Database} from "bun:sqlite"
import {dirname} from "node:path"
import {mkdirSync} from "node:fs"
import {adHits, check, defaults, fields, generate, startMs, validate, number} from "./planner"

const file=process.env.DB_PATH||"./data/culture.db"
mkdirSync(dirname(file), {recursive:true})
export const db=new Database(file,{create:true})
db.exec(`PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
PRAGMA secure_delete=ON;
PRAGMA busy_timeout=3000;
CREATE TABLE IF NOT EXISTS events(
 id INTEGER PRIMARY KEY,slug TEXT UNIQUE NOT NULL,theme TEXT,location TEXT,start_time TEXT,
 capacity INTEGER,budget_limit INTEGER,audience TEXT,style TEXT,purged_at TEXT);
CREATE TABLE IF NOT EXISTS plan_items(
 event_id INTEGER REFERENCES events,section TEXT,content TEXT,PRIMARY KEY(event_id,section));
CREATE TABLE IF NOT EXISTS registrations(
 id INTEGER PRIMARY KEY,event_id INTEGER REFERENCES events,name TEXT,phone TEXT,notes TEXT,
 consent_accepted INTEGER NOT NULL CHECK(consent_accepted=1),ticket_hash TEXT UNIQUE,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP,checked_at TEXT,rating INTEGER,feedback TEXT,excerpt TEXT,
 UNIQUE(event_id,phone));
CREATE TABLE IF NOT EXISTS reminders(
 id INTEGER PRIMARY KEY,registration_id INTEGER REFERENCES registrations,stage TEXT,due_at TEXT,
 status TEXT DEFAULT 'pending',sent_at TEXT,UNIQUE(registration_id,stage));
CREATE TABLE IF NOT EXISTS privacy_audits(
 id INTEGER PRIMARY KEY,event_id INTEGER REFERENCES events,action TEXT,detail TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS ad_law_checks(
 id INTEGER PRIMARY KEY,event_id INTEGER REFERENCES events,replaced INTEGER,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT);
INSERT OR IGNORE INTO settings VALUES('version','1.0.0');`)
const run=(sql:string,...args:any[])=>db.query(sql).run(...args)
export const all=(sql:string,...args:any[]):any[]=>db.query(sql).all(...args)
export function audit(id:number,action:string,detail:string){
  run("INSERT INTO privacy_audits(event_id,action,detail) VALUES(?,?,?)",id,action,detail)
}
export function get(key:number|string,publicView=false) {
  const [e]=all("SELECT * FROM events WHERE "+(typeof key==="number"?"id":"slug")+"=?",key)
  check(e,"活动不存在",404)
  e.plan=Object.fromEntries(all("SELECT * FROM plan_items WHERE event_id=?",e.id).map(r=>[r.section,JSON.parse(r.content)]))
  e.ai_engine=e.plan.ai_engine||"offline-rules"
  delete e.plan.ai_engine
  e.expenses=e.plan.expenses??null
  delete e.plan.expenses
  e.registered=all("SELECT count(*) n FROM registrations WHERE event_id=?",e.id)[0].n
  e.remaining=e.purged_at?0:e.capacity-e.registered
  e.ends_at=new Date(startMs(e)+180*60000).toISOString()
  if(publicView) {
    const {theme,slug,location,start_time,ends_at,capacity,remaining,audience,style,purged_at}=e
    return {theme,slug,location,start_time,ends_at,capacity,remaining,audience,style,closed:!!purged_at,highlights:e.plan.highlights.flat()}
  }
  e.replaced=all("SELECT replaced FROM ad_law_checks WHERE event_id=? ORDER BY id DESC LIMIT 1",e.id)[0]?.replaced||0
  return e
}
function due(e:any,h:number){return new Date(startMs(e)-h*3600000).toISOString()}
export const save=db.transaction((b:any,id?:number,regen=false,ai?:any)=>{
  const prev=id?get(id):undefined
  if(prev && !regen && Object.hasOwn(b,"expenses")){
    check(Object.keys(b).length===1 && Array.isArray(b.expenses) && b.expenses.length===prev.plan.budget.length,"请逐项填写实支")
    const amounts=b.expenses.map(v=>number(v,0,prev.budget_limit))
    check(amounts.reduce((a,b)=>a+b,0)<=prev.budget_limit,"实支合计超过活动预算上限")
    run("INSERT OR REPLACE INTO plan_items VALUES(?,?,?)",id,"expenses",JSON.stringify(amounts))
    return get(id!)
  }
  const e=fields(b,prev)
  check(!prev?.purged_at,"活动已结束",409)
  check(startMs(e)+10800000>Date.now(),"活动结束时间已过")
  check(e.capacity>=(prev?.registered||0),"人数不能低于已报名人数")
  const changed=prev && Object.entries(e).some(([k,v])=>prev[k]!==v)
  const plan=ai?ai.plan:!regen && b.plan?validate(b.plan,e):!regen && prev && !changed?prev.plan:generate(e)
  if(prev?.expenses) {
    check(prev.expenses.reduce((a,b)=>a+b,0)<=e.budget_limit,"新预算不能低于已登记的实支")
    check(JSON.stringify(plan.budget.map(r=>r[0]))===JSON.stringify(prev.plan.budget.map(r=>r[0])),"已登记实支，请保留原预算科目")
  }
  if(!id){
    const slug="ja-"+crypto.randomUUID().slice(0,8)
    id=Number(run("INSERT INTO events(slug,theme,location,start_time,capacity,budget_limit,audience,style) VALUES(?,?,?,?,?,?,?,?)",slug,...Object.values(e)).lastInsertRowid)
  }else{
    run("UPDATE events SET theme=?,location=?,start_time=?,capacity=?,budget_limit=?,audience=?,style=? WHERE id=?",...Object.values(e),id)
    for(const h of [24,2])run("UPDATE reminders SET due_at=? WHERE stage=? AND status='pending' AND registration_id IN (SELECT id FROM registrations WHERE event_id=?)",due(e,h),h+"h",id)
  }
  for(const [section,rows] of Object.entries(plan))run("INSERT OR REPLACE INTO plan_items VALUES(?,?,?)",id,section,JSON.stringify(rows))
  run("INSERT OR REPLACE INTO plan_items VALUES(?,?,?)",id,"ai_engine",JSON.stringify(ai?"deepseek-chat":prev&&!changed&&!regen?prev.ai_engine:"offline-rules"))
  const hits=adHits(b,!regen)+(ai?.hits||0)
  run("INSERT INTO ad_law_checks(event_id,replaced) VALUES(?,?)",id,hits)
  audit(id,"ad_check",`宣传用语检查通过，替换 ${hits} 处`)
  return get(id)
})
const digest=(v:string)=>new Bun.CryptoHasher("sha256").update(v).digest("hex")
const mask=(v:string)=>v?v.slice(0,3)+"****"+v.slice(-4):"已清除"
export const register=db.transaction((slug:string,b:any)=>{
  const e=get(slug)
  check(b.consent_accepted===true,"请勾选本次活动的隐私知情同意")
  check(!e.purged_at && startMs(e)+10800000>Date.now(),"活动已结束",409)
  check(typeof b.phone==="string" && /^1[3-9]\d{9}$/.test(b.phone),"请输入有效的 11 位手机号")
  check(typeof b.name==="string" && b.name.trim() && b.name.length<=25,"请填写姓名或昵称")
  const notes=b.notes??b.remark??""
  check(typeof notes==="string" && notes.length<=150,"备注限 150 字")
  check(!all("SELECT id FROM registrations WHERE event_id=? AND phone=?",e.id,b.phone).length,"该手机号已报名",409)
  check(e.remaining>0,"席位已满",409)
  const code=crypto.randomUUID().replaceAll("-","").slice(0,12).toUpperCase()
  const id=run("INSERT INTO registrations(event_id,name,phone,notes,consent_accepted,ticket_hash) VALUES(?,?,?,?,1,?)",e.id,b.name.trim(),b.phone,notes,digest(code)).lastInsertRowid
  const now=new Date().toISOString()
  for(const h of [0,24,2])run("INSERT INTO reminders(registration_id,stage,due_at,status,sent_at) VALUES(?,?,?,?,?)",id,h?h+"h":"confirmation",h?due(e,h):now,h?"pending":"sent",h?null:now)
  audit(e.id,"register",`参与者 #${id} 同意本活动用途，确认提醒已模拟发送`)
  return {ticket_code:code,remaining:e.remaining-1,phone:mask(b.phone)}
})
export function participant(slug:string,action:string,b:any){
  const e=get(slug),code=b.ticket_code??b.code
  check(typeof code==="string" && /^[a-f0-9]{12}$/i.test(code),"请检查电子凭证")
  const [p]=all("SELECT id,checked_at FROM registrations WHERE event_id=? AND ticket_hash=?",e.id,digest(code.toUpperCase()))
  check(p,"凭证无效",404)
  if(action==="checkin"){
    check(!e.purged_at,"活动已结束",409)
    if(!p.checked_at){
      run("UPDATE registrations SET checked_at=CURRENT_TIMESTAMP WHERE id=?",p.id)
      audit(e.id,"checkin",`参与者 #${p.id} 已签到`)
    }
  }else{
    check(p.checked_at,"请先签到",409)
    const rating=number(b.rating,1,5),comment=b.feedback??b.comment??""
    check(typeof comment==="string" && comment.length<=300,"留言限 300 字")
    // Only verbatim, non-identifying fragments from a closed vocabulary enter reports.
    const excerpt=comment.match(/讲解生动|路线清晰|节奏舒适|很有收获|手绘很有趣|希望增加休息时间|时间太短|体验很好|非常满意|活动很棒|建议多些互动|喜欢这个活动|组织有序|风景很美|老师很耐心/g)?.slice(0,3).join("，")||null
    run("UPDATE registrations SET rating=?,feedback=?,excerpt=? WHERE id=?",rating,e.purged_at?null:comment,excerpt,p.id)
    audit(e.id,"feedback","已记录匿名评价")
  }
  return {ok:true}
}
export function people(id:number){
  return all("SELECT id,name,phone,created_at,checked_at,rating,excerpt FROM registrations WHERE event_id=? ORDER BY id DESC",id)
    .map(p=>({...p,name:p.phone?(p.name.match(/^[\p{L}]/u)?.[0]||"客")+"**":p.name,phone:mask(p.phone)}))
}
export function reminders(id:number){
  return all(`SELECT r.*,p.phone FROM reminders r JOIN registrations p ON p.id=r.registration_id
    WHERE p.event_id=? ORDER BY r.id DESC`,id).map(r=>({...r,phone:mask(r.phone)}))
}
export const send=db.transaction((id:number)=>{
  const n=run(`UPDATE reminders SET status='sent',sent_at=? WHERE status='pending' AND
    registration_id IN (SELECT id FROM registrations WHERE event_id=?)`,new Date().toISOString(),id).changes
  audit(id,"send",`主持人提前触发，模拟发送 ${n} 条会前提醒`)
  return {sent:n}
})
export function purge(id:number,auto=false){
  const result=db.transaction(()=>{
    const e=get(id)
    if(e.purged_at)return {ok:true,anonymized:0}
    people(id).reverse().forEach((p,i)=>run("UPDATE registrations SET name=?,phone=NULL,notes=NULL,feedback=NULL WHERE id=?",
      "已匿名参与者 #"+String(i+1).padStart(2,"0"),p.id))
    const cancelled=run("UPDATE reminders SET status='cancelled' WHERE status='pending' AND registration_id IN (SELECT id FROM registrations WHERE event_id=?)",id).changes
    run("UPDATE events SET purged_at=CURRENT_TIMESTAMP WHERE id=?",id)
    audit(id,"purge",(auto?"自动":"手动")+`匿名化 ${e.registered} 人，取消 ${cancelled} 条提醒`)
    return {ok:true,anonymized:e.registered,cancelled}
  })()
  db.exec("PRAGMA wal_checkpoint(TRUNCATE)")
  return result
}
export function expire(){
  for(const e of all("SELECT id,start_time FROM events WHERE purged_at IS NULL"))
    if(startMs(e)+10800000<=Date.now())purge(e.id,true)
}
if(!all("SELECT id FROM events LIMIT 1").length)db.transaction(()=>{
  const e=save(defaults)
  const comments=["讲解生动，手绘很有趣","路线清晰，节奏舒适","希望增加休息时间","老师很耐心","很有收获"]
  for(const [i,name] of ["林溪","周橙","苏简","方禾","江南","徐遥","丁一","卢燕"].entries()){
    const {ticket_code}=register(e.slug,{name,phone:"1380000660"+i,consent_accepted:true})
    if(i<6)participant(e.slug,"checkin",{ticket_code})
    if(i<5)participant(e.slug,"feedback",{ticket_code,rating:[5,5,4,5,4][i],feedback:comments[i]})
  }
})()
expire()
