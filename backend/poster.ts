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
export function poster(e:any,url:string,t:number,wide:boolean,bg=""){
  const [w,h]=wide?[1200,675]:[1080,1920]
  const gold=["#ffdfa0","#ffd299","#ffdf89"][t],white="#fffaf0"
  const art=bg?`<image x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" href="data:${bg}"/>`:
    scene(t).replace('width="1000" height="530"',`width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"`).replace(inks[t][0],"#172335")
  const title=e.theme.replace(/^.{1,20}办一场(?=.{5,})/,"")
  const chars=Array.from<string>(title),max=wide?9:11
  const rows=chars.length<=max?1:chars.length<=max*2?2:3
  const br=title.indexOf("与")
  const n=rows===2&&br>=chars.length*.35&&br<=max&&chars.length-br<=max?br:Math.ceil(chars.length/rows)
  const size=Math.min(rows===3?(wide?56:72):wide?72:86,Math.floor((wide?640:940)/Math.max(n,chars.length-(rows-1)*n))-3)
  const x=wide?52:68,y=wide?168:195,step=Math.min(size*1.18,rows===3?wide?65:83:105)
  const heading=repeat(rows,i=>text(chars.slice(i*n,i===rows-1?undefined:(i+1)*n).join(""),x,y+i*step,size,white,true))
  const [line,a,b]=/手绘|建筑/.test(title)?["沿着砖墙的光影，画下街巷的记忆","建筑漫步","手绘沙龙"]:
    /评书.*茶艺/.test(title)?["听一段旧事，品一盏新茶","汉口评书","非遗茶艺"]:["相约现场，遇见城市的另一面","文化体验","现场交流"]
  function pill(s:string,left:number,top:number,width:number,font=24,solid=false){
    return `<rect x="${left}" y="${top}" width="${width}" height="48" rx="24" fill="${solid?gold:"#11151a"}" fill-opacity="${solid?1:.64}" stroke="${gold}" stroke-opacity=".52"/><g text-anchor="middle">${text(s,left+width/2,top+32,font,solid?"#171519":white)}</g>`
  }
  const date=e.start_time.slice(0,16).replace("T","　").replaceAll("-",".")
  const qx=wide?974:792,qy=wide?406:1550
  const glass=(left:number,top:number,width:number,height:number)=>`<rect x="${left}" y="${top}" width="${width}" height="${height}" rx="24" fill="#0a0c11" fill-opacity=".72" stroke="${gold}" stroke-opacity=".52" style="backdrop-filter:blur(18px)"/>`
  const location=Array.from<string>(e.location)
  const place=repeat(location.length>24?2:1,i=>text(location.slice(i*25,i*25+25).join(""),wide?76:104,(wide?494:1664)+i*28,Math.min(wide?26:33,Math.floor(595/Math.min(25,location.length))),white))
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs><linearGradient id="shade" x2="${wide?1:0}" y2="${wide?0:1}" stop-color="#0c0a09">
  <stop stop-color="#0c0a09" stop-opacity=".78"/>
  ${wide?'<stop offset=".36" stop-color="#0c0a09" stop-opacity=".59"/><stop offset=".69" stop-color="#0c0a09" stop-opacity="0"/>':'<stop offset=".26" stop-color="#0c0a09" stop-opacity="0"/><stop offset=".70" stop-color="#0c0a09" stop-opacity="0"/><stop offset="1" stop-color="#0c0a09" stop-opacity=".78"/>'}
  </linearGradient><filter id="shadow" x="-10%" y="-25%" width="120%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-opacity=".72"/></filter></defs>
  ${art}<rect width="${w}" height="${h}" fill="url(#shade)"/>
  ${text("MOYI CULTURE   ·   墨以文化特别呈现",x,wide?63:83,wide?20:26,gold)}
  <path d="M${wide?420:552} ${wide?56:74}H${wide?552:901}" stroke="${gold}" stroke-opacity=".8"/>
  ${text(date.slice(0,4),wide?572:934,wide?63:83,wide?21:28,gold)}
  <g filter="url(#shadow)"><g letter-spacing="3">${heading}</g>${text(line,x+3,y+(rows-1)*step+(wide?55:64),wide?26:32,white)}</g>
  ${wide?glass(52,392,654,156)+glass(958,391,216,258):glass(58,1510,964,308)}
  ${text(date,wide?76:104,wide?448:1600,wide?37:49,gold,true)}${place}
  ${repeat(3,i=>pill(["限量 "+e.capacity+" 席",a,b][i],(wide?52:104)+i*202,wide?571:1730,184,23,!i))}
  <rect x="${qx}" y="${qy}" width="184" height="184" rx="16" fill="white"/>
  ${qr(url,qx+2,qy+2,180).replace('<rect width="45" height="45" fill="white"/>','')}
  <g text-anchor="middle">${text("扫码立即报名",qx+92,qy+222,24,white)}</g>
  ${pill("AI 辅助生成",wide?1014:850,wide?27:1842,168,21)}
  </svg>`
}
