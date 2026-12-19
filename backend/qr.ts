// QR Code Model 2, version 5-L. One 108-byte data block, 26 parity bytes.
import {check} from "./planner"
export function matrix(url:string){
  const bytes=new TextEncoder().encode(url)
  check(bytes.length<=106,"报名网址过长")
  const bits:number[]=[]
  function push(v:number,n:number){for(let i=n-1;i>=0;i--) bits.push(v>>i&1)}
  push(4,4);push(bytes.length,8)
  for(const v of bytes)push(v,8)
  push(0,4)
  for(let i=0;bits.length<864;i++)push(i%2?17:236,8)
  function mul(x:number,y:number){
    let z=0
    for(let i=7;i>=0;i--) z=(z<<1 ^ (z>>7)*0x11d) ^ ((y>>i&1)*x)
    return z
  }
  let gen=[1],root=1
  for(let i=0;i<26;i++){
    gen=[...gen,0].map((n,j)=>n^mul(gen[j-1]||0,root))
    root=mul(root,2)
  }
  const rem=Array(26).fill(0)
  for(let i=0;i<864;i+=8){
    const f=rem.shift()^bits.slice(i,i+8).reduce((s,b)=>2*s+b,0)
    rem.push(0)
    for(let j=0;j<26;j++)rem[j]^=mul(gen[j+1],f)
  }
  rem.forEach(v=>push(v,8))
  const n=37,a=Array.from({length:n},()=>Array(n).fill(null))
  for(let i=0;i<n;i++) a[6][i]=a[i][6]=i%2===0
  for(const [x,y] of [[3,3],[33,3],[3,33],[30,30]]){
    const r=x===30?2:4
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
      const d=Math.max(Math.abs(i),Math.abs(j))
      if(a[y+i]?.[x+j]!==undefined)a[y+i][x+j]=r===2?d!==1:d!==2&&d!==4
    }
  }
  // L, mask 0, BCH format word, copied to both edges.
  const bit=(i:number)=>!!(0x77c4>>i&1)
  for(let i=0;i<=5;i++)a[i][8]=bit(i)
  a[7][8]=bit(6);a[8][8]=bit(7);a[8][7]=bit(8)
  for(let i=9;i<15;i++)a[8][14-i]=bit(i)
  for(let i=0;i<8;i++)a[8][36-i]=bit(i)
  for(let i=8;i<15;i++)a[22+i][8]=bit(i)
  a[29][8]=true
  let k=0,up=true
  for(let x=36;x>0;x-=2){
    if(x===6)x--
    for(let j=0;j<n;j++)for(let c=x;c>=x-1;c--){
      const y=up?n-1-j:j
      if(a[y][c]===null)a[y][c]=!!bits[k++]!==((c+y)%2===0)
    }
    up=!up
  }
  return a
}
export function qr(url:string,x=0,y=0,size=450){
  const path=matrix(url).map((row,y)=>row.map((v,x)=>v?`M${x+4} ${y+4}h1v1h-1z`:"").join("")).join("")
  return `<g transform="translate(${x} ${y}) scale(${size/45})" shape-rendering="crispEdges"><rect width="45" height="45" fill="white"/><path d="${path}" fill="#081621"/></g>`
}
export const qrSvg=(url:string)=>`<svg xmlns="http://www.w3.org/2000/svg" width="450" height="450" viewBox="0 0 450 450">${qr(url)}</svg>`
