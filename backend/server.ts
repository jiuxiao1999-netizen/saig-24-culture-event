import {compose,artwork,ai_ready,engines} from "./ai_client"
import {all,expire,get,participant,people,purge,register,reminders,save,send} from "./db"
import {check,summary} from "./planner"
import {poster,scene} from "./poster"
import {qrSvg} from "./qr"
const start=Date.now(),root=import.meta.dir+"/../frontend/"
const json=(data:any,status=200)=>Response.json(data,{status,headers:{"cache-control":"no-store"}})
const svg=(s:string)=>new Response(s,{headers:{"Content-Type":"image/svg+xml; charset=utf-8","Cache-Control":"no-store"}})
const server=Bun.serve({
 idleTimeout:120,hostname:process.env.HOST||"127.0.0.1",port:Number(process.env.PORT||8764),maxRequestBodySize:65536,
 async fetch(req){
  try{
    const ip=req.headers.get("x-real-ip")?.trim()||req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim()||server.requestIP(req)?.address||"local"
    const url=new URL(req.url),path=url.pathname,method=req.method
    const origin=url.hostname==="culture.wcy0926lzy.com"?"https://culture.wcy0926lzy.com":url.origin
    const t=["1","green","watercolor"].includes(url.searchParams.get("template")||"")?1:["2","night"].includes(url.searchParams.get("template")||"")?2:0
    if(method==="GET"){
      if(path==="/"||/^\/signup\/[\w-]+$/.test(path))return new Response(Bun.file(root+(path==="/"?"index":"signup")+".html"),{headers:{"Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"}})
      if(/^\/assets\/[012]\.jpg$/.test(path))return new Response(Bun.file(import.meta.dir+"/presets/"+path.slice(-5)))
      if(path==="/assets/scene.svg")return svg(scene(t))
      if(/^\/assets\/[\w-]+\.(css|js)$/.test(path))return new Response(Bun.file(root+path))
      if(path==="/favicon.ico")return new Response(null,{status:204})
    }
    let b:any={}
    if(method!=="GET"){
      check(!req.headers.get("origin")||req.headers.get("origin")===origin,"来源不匹配",403)
      if(req.body){
        try{b=await req.json()}catch{check(false,"请求格式错误")}
        check(b && typeof b==="object"&&!Array.isArray(b),"请求格式错误")
      }
    }
    expire()
    if(path==="/api/health"&&method==="GET")return json({ok:true,service:"saig-24-culture-event",version:"1.2.0",ai_ready,engines,db_tables:all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").length,events_count:all("SELECT count(*) n FROM events")[0].n,persistence:"sqlite-wal",uptime_sec:Math.floor((Date.now()-start)/1000)})
    if(path==="/api/events"){
      if(method==="GET")return json(all("SELECT * FROM events ORDER BY id DESC"))
      if(method==="POST")return json(save(b,undefined,false,b.plan?undefined:await compose(b,undefined,ip)),201)
    }
    const pub=path.match(/^\/api\/public\/events\/([\w-]+)(?:\/(\w+))?$/)
    if(pub){
      const [,slug,a]=pub
      if(!a&&method==="GET")return json(get(slug,true))
      if(method==="POST"&&a==="register")return json(register(slug,b),201)
      if(method==="POST"&&["checkin","feedback"].includes(a))return json(participant(slug,a,b))
    }
    const match=path.match(/^\/api\/events\/(\d+)(?:\/([\w./-]+))?$/)
    if(match){
      const id=Number(match[1]),a=match[2],e=get(id),link=origin+"/signup/"+e.slug
      if(method==="GET"){
        if(!a)return json(e)
        if(a==="qr.svg")return svg(qrSvg(link))
        if(a==="poster.svg")return svg(poster(e,link,t,/landscape|horizontal|1200/.test(url.search),await artwork(e,t,ip,/landscape|horizontal|1200/.test(url.search))))
        if(a==="registrations")return json(people(id))
        if(a==="reminders")return json(reminders(id))
        if(a==="audits")return json(all("SELECT * FROM privacy_audits WHERE event_id=? ORDER BY id DESC",id))
        if(a==="summary")return json(summary(e,people(id),reminders(id)))
        if(a==="summary.md")return new Response(summary(e,people(id),reminders(id)).md,{headers:{"Content-Type":"text/markdown; charset=utf-8","Content-Disposition":'attachment; filename="summary.md"',"Cache-Control":"no-store"}})
      }
      if(method==="PATCH"&&!a)return json(save(b,id))
      if(method==="POST"){
        if(a==="regenerate")return json(save(b,id,true,await compose(b,e,ip)))
        if(a==="summary")return json(summary(e,people(id),reminders(id)))
        if(a==="reminders/send-due")return json(send(id))
        if(a==="purge-privacy")return json(purge(id))
      }
    }
    return json({error:"未找到页面"},404)
  }catch(err:any){
    if(!err.status)console.error("Request failed",err.name)
    return json({error:err.status?err.message:"服务暂时不可用"},err.status||500)
  }
 }
})
setInterval(expire,15000)
console.log("墨以文化",server.url.href)
