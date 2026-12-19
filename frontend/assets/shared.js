const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const html=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;")
const icons={
  calendar:"M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 5h3",
  pin:"M12 22S4 14 4 10a8 8 0 0 1 16 0c0 4-8 12-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  qr:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h2v2h-2zM21 14v3m-7 4h4m3 0h.1",
  edit:"M4 20l1-5L17 3l4 4L9 19ZM14 6l4 4",
  plan:"M8 5H4v16h16V5h-4M8 3h8v5H8zM8 12h8m-8 4h5",
  copy:"M4 10h4l12-6v16L8 14H4zM7 14l1 6h4l-2-5",
  poster:"M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M15 9h1",
  people:"M15 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M3 21a8 7 0 0 1 16 0M18 5q5 3 0 6m1 4q3 1 3 5",
  summary:"M4 3v18h17M9 16v-5m5 5V5m5 11V8",
  down:"M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  moon:"M21 14A9 9 0 0 1 10 3 9 9 0 1 0 21 14Z",
  sun:"M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"
}
function icon(key){return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[key]}"/></svg>`}
let timer
function toast(s){
  clearTimeout(timer)
  const el=$("#toast")
  if($("dialog").open)$("dialog").append(el)
  else document.body.append(el)
  el.textContent=s;el.hidden=false
  timer=setTimeout(()=>el.hidden=true,3400)
}
async function api(path,method="GET",body){
  const res=await fetch("/api/"+path,{method,signal:AbortSignal.timeout(95000),headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})
  const data=await res.json()
  if(!res.ok)throw new Error(data.error)
  return data
}
function guard(fn){
  return async event=>{
    try{await fn(event)}catch(e){toast(e.message)}
  }
}
function click(id,fn){$(id).onclick=guard(fn)}
function dialog(title,body){
  $("#modal").innerHTML=`<div class="row"><h2>${title}</h2><button id="close" aria-label="关闭">×</button></div>${body}`
  click("#close",()=>$("dialog").close())
  $("dialog").showModal()
}
function intro(e,actions="",pub=false){
  const d=new Date(e.start_time+"Z"),closed=e.closed||e.purged_at
  $("#intro").innerHTML=`<div class="hero">
    <div class="illustration"></div>
    <div class="heroText">
    <div class="meta"><span class="status ${closed?"ended":""}">${closed?"已结束":e.remaining?"报名中":"已满员"}</span>
    <span>${html(e.style)}　 /　${pub?"剩余 "+e.remaining:"已报 "+e.registered} 席 · 共 ${e.capacity} 席</span></div>
    <h1>${html(e.theme)}</h1>
    <div class="details"><span>${icon("calendar")}${e.start_time.slice(0,10).replaceAll("-",".")}　周${"日一二三四五六"[d.getUTCDay()]}　${e.start_time.slice(11)}</span><span>${icon("pin")}${html(e.location)}</span></div>
    ${actions}
    </div></div>`
}
const root=document.documentElement
root.dataset.theme=localStorage.getItem("moyi-theme")||"light"
document.addEventListener("DOMContentLoaded",()=>{
  const refresh=()=>$("#mode").innerHTML=icon(root.dataset.theme==="dark"?"sun":"moon")
  refresh()
  click("#mode",()=>{
    root.dataset.theme=root.dataset.theme==="dark"?"light":"dark"
    localStorage.setItem("moyi-theme",root.dataset.theme)
    refresh()
  })
})
