import {qr} from "./qr"
const repeat=(n:number,fn:(i:number)=>string)=>Array.from({length:n},(_,i)=>fn(i)).join("")
const esc=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
const inks=[
 ["#f7efdd","#bb402d","#712c26","#263e47","#efae70","#ffe2b4"],
 ["#e4f0e7","#28766c","#184d50","#153c4e","#9ac7b3","#fff2ca"],
 ["#101f38","#dfad60","#805735","#0a1528","#344970","#ffdc97"]
]
// Original riverside print. All geometry is embedded in each exported SVG.
export function scene(t:number){
  const [paper,red,brick,ink,light,gold]=inks[t],night=t===2
  const facade=night?"#425572":red,trim=night?red:gold
  let seed=81
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  function block(x:number,y:number,w:number,h:number,n:number,floors:number,col:string){
    const step=w/n,high=h/floors
    return `<g transform="translate(${x} ${y})">
    <path d="M0 0l-42 23v${h}h42Z" fill="${ink}"/>
    <rect width="${w}" height="${h}" fill="${col}"/>
    ${repeat(Math.floor(h/6),i=>`<path d="M0 ${i*6}h${w}" stroke="${brick}" opacity=".32"/>`)}
    ${repeat(floors,j=>`<g transform="translate(0 ${j*high})"><path d="M-4 0H${w+4}m-4 6H0" stroke="${trim}" stroke-width="3"/>
    ${repeat(n,i=>`<g transform="translate(${step*(i+.5)} 14)"><path d="M-11 ${high-23}V14a11 11 0 0 1 22 0V${high-23}Z" fill="${night&&rand()>.38?gold:ink}" stroke="${trim}" stroke-width="2"/>
    <path d="M0 4V${high-23}M-11 15h22M-15 ${high-22}h30" stroke="${trim}" stroke-width="2"/></g>`)}
    </g>`)}
    <path d="M-7 0H${w+7}l-12 -11H4Z" fill="${ink}"/></g>`
  }
  function tree(x:number,y:number,s:number){
    return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-4 0L-2 -67L-36 -104L0 -76L9 -135L5 -78L45 -110L3 -65L5 0" fill="${ink}"/>
    ${repeat(55,i=>`<circle cx="${Math.sin(i)*rand()*52}" cy="${-120+Math.cos(i)*rand()*36}" r="${5+rand()*18}" fill="${[ink,brick,facade,ink][i%4]}" opacity=".92"/>`)}</g>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="530" viewBox="0 0 1000 530">
  <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${paper}"/><stop offset="1" stop-color="${light}"/></linearGradient>
  <pattern id="lines" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4L4 0" stroke="${trim}" opacity=".35"/></pattern></defs>
  <rect width="1000" height="530" fill="url(#sky)"/>
  ${night?`
  ${repeat(64,()=>`<circle cx="${rand()*1000}" cy="${rand()*220}" r="${.6+rand()*1.6}" fill="${gold}"/>`)}
  <circle cx="356" cy="141" r="84" fill="${gold}"/>
  <circle cx="333" cy="123" r="79" fill="${paper}"/>`:t===1?`
  <circle cx="487" cy="209" r="84" fill="#eda763"/>
  ${repeat(26,i=>`<ellipse cx="${rand()*1100}" cy="${280+rand()*60}" rx="${160+rand()*120}" ry="${80+rand()*62}" fill="${i%2?light:paper}" opacity=".16"/>`)}
  `:`<circle cx="488" cy="217" r="137" fill="${red}"/>`}
  ${repeat(28,i=>`<path d="M${rand()*1000} ${80+rand()*250}h${50+rand()*240}" stroke="${paper}" stroke-width="${1+rand()*6}" opacity=".62"/>`)}
  ${repeat(8,i=>`<path transform="translate(${225+i*36} ${80+Math.sin(i)*27}) scale(${.4+rand()})" d="M-16 -6Q-4 -6 0 0Q4 -10 17 -10Q4 -8 0 4Z" fill="${night?gold:ink}"/>`)}
  <g fill="${ink}" opacity=".19">${repeat(52,i=>`<rect x="${20*i}" y="${275+rand()*95}" width="25" height="130"/>`)}</g>
  <g stroke="${ink}" fill="none" opacity=".8"><path d="M0 334H600M0 350H600" stroke-width="5"/>
  ${repeat(4,i=>`<path d="M${i*175} 425V238h12v187M${i*175} 238q88 145 175 0M${i*175} 238l-55 96m65-96 55 96" stroke-width="3"/>`)}
  ${repeat(20,i=>`<path d="M${i*30} 348l15-14 15 14M${i*30} 334v-${100-Math.round(72*Math.abs(Math.sin(i*30/175*Math.PI)))}"/>`)}</g>
  <rect y="402" width="1000" height="128" fill="${night?ink:light}"/>
  ${repeat(140,i=>`<path d="M${rand()*1000} ${406+rand()*124}h${10+rand()*140}" stroke="${i%2?trim:ink}" opacity=".36" stroke-width="${1+rand()*3}"/>`)}
  <g transform="translate(108 406)" fill="${ink}"><path d="M0 0h175l-22 15H16ZM22-5v-21h114v21ZM48-30v-13h56v13ZM72-46v-20h9v20Z"/>
  <path d="M25-16h108" stroke="${gold}" stroke-width="7" stroke-dasharray="9 4"/></g>
  ${night?repeat(88,()=>`<path d="M${245+rand()*195} ${410+rand()*120}h${12+rand()*38}" stroke="${gold}" stroke-width="3" opacity=".6"/>`):""}
  ${t===1?tree(115,445,1.9)+tree(280,422,1.2):""}
  ${block(371,298,158,138,4,2,brick)}
  ${block(480,239,244,216,6,3,facade)}
  <g transform="translate(617 0)">
  <path d="M0 257V95L65 64V253Z" fill="${ink}"/>
  <path d="M50 249V78h113v171Z" fill="${facade}"/>
  <path d="M0 95l35-36h101l28 19H50ZM75 57l31-36 35 36Z" fill="${ink}"/>
  <path d="M106 5V44M43 78H170M40 166H170M48 231H170M55 175v48m100-48v48" stroke="${trim}" stroke-width="5"/>
  <rect x="51" y="85" width="110" height="76" fill="url(#lines)"/>
  <circle cx="106" cy="122" r="37" fill="${gold}" stroke="${ink}" stroke-width="6"/>
  ${repeat(12,i=>`<path transform="rotate(${30*i} 106 122)" d="M106 91v6" stroke="${ink}" stroke-width="3"/>`)}
  <path d="M89 110l17 12 15-21" fill="none" stroke="${ink}" stroke-width="4"/>
  ${repeat(5,i=>`<rect x="${66+i*17}" y="178" width="10" height="44" fill="${ink}"/>`)}
  <ellipse cx="26" cy="134" rx="17" ry="33" fill="${trim}"/><path d="M26 109v26l12 9" stroke="${ink}" stroke-width="3" fill="none"/></g>
  ${block(667,245,202,215,5,3,facade)}
  ${block(880,179,165,306,4,4,brick)}
  <path d="M836 186l94-66 110 66Z" fill="${ink}"/><path d="M868 178l65-42 80 42Z" fill="${facade}"/>
  ${tree(436,441,.77)}${tree(516,451,.6)}${tree(826,462,1.1)}${tree(965,478,1.6)}
  <path d="M292 437L1000 462V540L292 452Z" fill="${ink}"/>
  <path d="M292 437L1000 462M328 450L1000 511" stroke="${trim}" stroke-width="4"/>
  ${repeat(32,i=>`<path d="M${315+i*23} ${441+i*.9}v-18" stroke="${ink}" stroke-width="4"/>`)}
  <path d="M310 426L1000 450" stroke="${ink}" stroke-width="3"/>
  </svg>`
}
function text(str:string,x:number,y:number,size:number,color:string,bold=false){
  return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${bold?700:500}" font-family="${bold?'Songti SC, STSong, serif':'PingFang SC, sans-serif'}">${esc(str)}</text>`
}
function lines(str:string,x:number,y:number,width:number,size:number,color:string,bold=false){
  const chars=Array.from(str),n=str.indexOf("与")>chars.length*.4 && str.indexOf("与")<chars.length*.72?str.indexOf("与"):Math.ceil(chars.length/2)
  const font=Math.min(size,Math.floor(width/Math.max(n,chars.length-n)))
  if(chars.length*size<=width)return text(str,x,y,size,color,bold)
  return text(chars.slice(0,n).join(""),x,y,font,color,bold)+text(chars.slice(n).join(""),x,y+font*1.24,font,color,bold)
}
export function poster(e:any,url:string,t:number,wide:boolean,bg=""){
  const [paper,red,,ink,,gold]=inks[t],fg=t===2?gold:ink
  const [w,h]=wide?[1200,675]:[1080,1920]
  const art=bg?`<defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="${paper}"/><stop offset=".17" stop-color="${paper}" stop-opacity="0"/><stop offset=".82" stop-color="${paper}" stop-opacity="0"/><stop offset="1" stop-color="${paper}"/></linearGradient></defs><g transform="translate(${wide?"510 172":"0 498"})"><image width="${wide?690:1080}" height="${wide?465:650}" href="data:${bg}" preserveAspectRatio="xMidYMid slice"/><rect width="${wide?690:1080}" height="${wide?465:650}" fill="url(#fade)"/></g>`:scene(t).replace('width="1000" height="530"',wide?'x="510" y="150" width="690" height="366"':'y="536" width="1080" height="573"')
  const info=e.plan.highlights.slice(0,3).flat()
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="${paper}"/>
  <desc>AI 辅助生成 · 仅用于本次活动宣传</desc>
  ${art}
  ${text("墨以文化    /    江岸文化现场",wide?48:72,wide?65:124,wide?24:37,red,true)}
  ${lines(e.theme,wide?48:68,wide?152:285,wide?1090:938,wide?54:90,fg,true)}
  ${text(e.start_time.replace("T","   "),wide?48:72,wide?272:488,wide?29:45,red,true)}
  ${lines(e.location,wide?48:72,wide?315:1190,wide?444:938,wide?22:39,fg)}
  ${info.map((s,i)=>text("0"+(i+1)+"   "+s,wide?48:72,(wide?398:1335)+i*(wide?36:65),Math.min(wide?20:35,Math.floor((wide?450:930)/(s.length+4))),fg)).join("")}
  ${qr(url,wide?966:682,wide?441:1518,wide?207:315)}
  ${text("扫码报名   /   "+e.capacity+" 席",wide?49:72,wide?562:1650,wide?26:48,red,true)}
  ${text("AI 辅助生成",wide?1050:810,wide?669:1890,wide?17:30,fg)}
  </svg>`
}
