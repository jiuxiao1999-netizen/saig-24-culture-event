import {chromium} from "../../order-26-event-planner/node_modules/playwright-core/index.mjs"
import assert from "node:assert/strict"
import {readFileSync,writeFileSync} from "node:fs"
import {execFileSync} from "node:child_process"
import {fileURLToPath} from "node:url"
import {get as localGet} from "node:http"
import {isolated,origin} from "./fixture.mjs"
const phone={width:390,height:844},desktop={width:1440,height:900}
const errors=[]
async function checkLayout(p){
  const result=await p.evaluate(()=>{
    const small=[...document.querySelectorAll("button,.button,select,summary")].filter(el=>{
      const box=el.getBoundingClientRect()
      return box.width>0 && (box.height<43.95||box.width<43.95)
    }).map(el=>el.outerHTML.slice(0,90))
    return {overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),small}
  })
  assert.deepEqual(result,{overflow:0,small:[]})
}
async function theme(p){
  const before=await p.locator("html").getAttribute("data-theme")
  await p.click("#mode")
  const after=before==="dark"?"light":"dark"
  assert.equal(await p.locator("html").getAttribute("data-theme"),after)
  await p.reload()
  await p.waitForSelector("h1")
  assert.equal(await p.locator("html").getAttribute("data-theme"),after)
  await checkLayout(p)
}
async function download(p,selector,file){
  const done=p.waitForEvent("download")
  await p.click(selector)
  await (await done).saveAs(file)
  return readFileSync(file)
}
await isolated(async({dir})=>{
 const browser=await chromium.launch({channel:"chrome",headless:true})
 try{
  const context=await browser.newContext({viewport:desktop,acceptDownloads:true})
  await context.route("**/*",route=>{
    const url=new URL(route.request().url())
    if(url.origin===origin||url.protocol==="data:")return route.continue()
    errors.push("External request "+url.origin)
    return route.abort()
  })
  context.on("page",p=>{
    p.setDefaultTimeout(5000)
    p.on("console",m=>{if(m.type()==="error")errors.push(m.text())})
    p.on("pageerror",e=>errors.push(e.message))
  })
  const p=await context.newPage()
  const tab=name=>p.click('[data-tab="'+name+'"]')
  await p.goto(origin)
  await p.waitForSelector(".timeline")
  await theme(p)
  await theme(p)
  await p.click("#create")
  await p.click("#sample1")
  assert.match(await p.inputValue("[name=theme]"),/灯影/)
  await p.click("#sample0")
  await p.click("#eventForm button")
  await p.locator("h1").filter({hasText:"汉剧"}).waitFor()
  await p.click("#adjust")
  await p.fill('[data-cell="schedule:0:1"]',"检查现场灯光")
  await p.click("#save")
  await p.getByText("检查现场灯光").waitFor()
  await p.reload()
  await p.getByText("检查现场灯光").waitFor()
  await tab("copy")
  assert.equal(await p.locator("article").count(),4)
  await p.click("#adjust")
  await p.fill("textarea:first-of-type","全网最低顶级第一汉剧")
  await p.click("#save")
  await p.waitForSelector("#copy0")
  assert.doesNotMatch(await p.innerText("#panel"),/全网最低|顶级|第一/)
  await p.click("#invite")
  const link=await p.getAttribute("dialog a.primary","href")
  assert(link.startsWith(origin+"/signup/"))
  await p.click("#close")
  await tab("poster")
  const images=[]
  for(const t of [0,1,2]){
    await p.click('[data-t="'+t+'"]')
    for(const orientation of ["v","h"]){
      await p.click("#"+orientation)
      const file=dir+"/"+t+orientation+".png"
      const png=await download(p,"#png",file)
      assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a")
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],orientation==="v"?[1080,1920]:[1200,675])
      images.push(file)
    }
  }
  const svg=await download(p,"a[download='moyi.svg']",dir+"/proof.svg")
  assert(svg.toString().includes("AI 辅助生成 · 仅用于本次活动宣传"))
  assert(!/<image|href=/.test(svg.toString()))
  const decoded=execFileSync("/usr/bin/swift",[fileURLToPath(new URL("./decode.swift",import.meta.url)),...images],{encoding:"utf8"}).trim().split("\n")
  assert.deepEqual(decoded,images.map(()=>link))
  // Send the future host header to loopback only. No DNS lookup or cloud request.
  const qrPath="/api/events/"+await p.inputValue("#events")+"/qr.svg"
  const rawSvg=await new Promise((resolve,reject)=>{
    localGet(origin+qrPath,{headers:{Host:"culture.wcy0926lzy.com"}},res=>{
      let body=""
      res.setEncoding("utf8")
      res.on("data",part=>body+=part)
      res.on("end",()=>resolve(body))
    }).on("error",reject)
  })
  const qrPNG=await p.evaluate(async svg=>{
    const img=new Image()
    img.src=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}))
    await img.decode()
    const canvas=document.createElement("canvas")
    canvas.width=canvas.height=450
    canvas.getContext("2d").drawImage(img,0,0)
    return canvas.toDataURL().split(",")[1]
  },rawSvg)
  writeFileSync(dir+"/qr.png",Buffer.from(qrPNG,"base64"))
  const official=execFileSync("/usr/bin/swift",[fileURLToPath(new URL("./decode.swift",import.meta.url)),dir+"/qr.png"],{encoding:"utf8"}).trim()
  assert.equal(official,link.replace(origin,"https://culture.wcy0926lzy.com"))
  console.log("PASS HTTPS QR host simulation on loopback")
  console.log("PASS event creation, plan editing, ad review, six PNG dimensions and Core Image QR decodes, SVG")
  await p.setViewportSize(phone)
  await checkLayout(p)
  for(const key of ["plan","copy","people","summary"]){
    await tab(key)
    await p.waitForSelector({people:".queue",summary:"#sheet",plan:".timeline",copy:"#copy0"}[key])
    await checkLayout(p)
  }
  await theme(p)
  await p.click("#create")
  await checkLayout(p)
  await p.click("#close")
  const mobile=await context.newPage()
  await mobile.setViewportSize(phone)
  await mobile.goto(link)
  await mobile.waitForSelector("#register")
  await checkLayout(mobile)
  await theme(mobile)
  await theme(mobile)
  await mobile.fill("[name=name]","陈小桥")
  await mobile.fill("[name=phone]","13900001234")
  await mobile.click("#register button")
  assert.equal(await mobile.locator("output").count(),0)
  await mobile.check("[name=consent_accepted]")
  await mobile.click("#register button")
  await mobile.waitForSelector("output")
  assert.match(await mobile.innerText("output"),/^[A-F0-9]{12}$/)
  await checkLayout(mobile)
  await mobile.click("#checkin")
  await mobile.getByText(/签到成功/).waitFor()
  await mobile.fill("textarea","讲解生动，路线清晰")
  await mobile.click("#feedback button")
  await mobile.getByText(/评价已记录/).waitFor()
  await tab("people")
  await p.waitForSelector("#send")
  const list=await p.innerText("#panel")
  assert(list.includes("139****1234")&&!list.includes("13900001234"))
  await checkLayout(p)
  await p.click("#send")
  await p.waitForSelector("#send",{state:"detached"})
  assert((await p.innerText(".queue")).includes("已发"))
  await p.setViewportSize(desktop)
  await tab("summary")
  await p.waitForSelector("#sheet")
  assert((await p.innerText("#sheet")).includes("签到率 100%"))
  assert((await p.innerText("#sheet")).includes("讲解生动"))
  assert((await download(p,"a[download]",dir+"/report.md")).toString().includes("提醒送达率 100%"))
  await p.click("#costs")
  for(const input of await p.locator("#expenses input").all())await input.fill("10")
  await p.click("#expenses button")
  await p.getByText(/实支 ¥60，/).waitFor()
  const pdf=await p.pdf({preferCSSPageSize:true,printBackground:true})
  const raw=pdf.toString("latin1")
  assert.equal(raw.match(/\/Type\s*\/Page\b/g)?.length,1)
  assert.match(raw,/\/MediaBox\s*\[0 0 59[45].*?84[12]/)
  await tab("people")
  await p.click("#purge")
  await p.click("#confirm")
  await p.getByText(/已匿名参与者/).waitFor()
  assert(!(await p.innerText("#panel")).includes("139****"))
  await mobile.reload()
  await mobile.getByText("活动已结束").waitFor()
  assert.equal(await mobile.locator("#register").count(),0)
  assert.deepEqual(errors,[])
  console.log("PASS desktop + 390x844 theme, layout, registration, check-in, feedback, send, MD, one A4 page and purge; zero external requests and browser errors")
 }finally{await browser.close()}
})
