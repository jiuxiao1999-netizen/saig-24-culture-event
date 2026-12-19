import {spawn,execFileSync} from "node:child_process"
import {mkdtempSync} from "node:fs"
import {resolve} from "node:path"
import {createConnection} from "node:net"
import {once} from "node:events"
import {setTimeout as wait} from "node:timers/promises"
export const origin="http://127.0.0.1:8764"
export async function isolated(fn){
  const dir=mkdtempSync(resolve(".test-")),file=dir+"/test.db"
  let child
  async function stop(){
    if(child && child.exitCode===null && child.signalCode===null){
      const exited=once(child,"exit")
      child.kill("SIGTERM")
      await exited
    }
  }
  async function start(){
    const taken=await new Promise(ok=>{
      const socket=createConnection(8764,"127.0.0.1")
      socket.once("connect",()=>{socket.destroy();ok(true)})
      socket.once("error",()=>ok(false))
    })
    if(taken)throw Error("8764 已占用，未执行写入")
    child=spawn("./start.sh",[],{stdio:"inherit",env:{...process.env,DB_PATH:file,HOST:"127.0.0.1",PORT:"8764"}})
    for(let i=0;i<60;i++){
      await wait(80)
      if(child.exitCode!==null)break
      try{
        const res=await fetch(origin+"/api/health")
        if((await res.json()).service==="saig-24-culture-event")return
      }catch{}
    }
    throw Error("测试服务未就绪")
  }
  try{
    await start()
    await fn({dir,file,restart:async()=>{await stop();await start()}})
  }finally{
    await stop()
    execFileSync("/usr/bin/trash",[dir])
  }
}
