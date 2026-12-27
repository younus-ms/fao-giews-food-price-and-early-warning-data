// Minimal Chrome DevTools Protocol driver using node's global WebSocket. No npm packages.
const {spawn} = require('child_process');
const fs = require('fs');

async function launch(opts={}){
  const port = opts.port || 9333;
  const userDir = '/tmp/cprof'+port;
  const chrome = spawn('google-chrome',[
    '--headless=new','--remote-debugging-port='+port,'--no-sandbox','--disable-gpu',
    '--disable-dev-shm-usage','--hide-scrollbars','--force-device-scale-factor=1',
    '--window-size=1400,1000','--user-data-dir='+userDir,'about:blank'
  ],{stdio:['ignore','pipe','pipe']});
  let err='';
  chrome.stderr.on('data',d=>{err+=d.toString();});
  let wsUrl=null;
  for(let i=0;i<80;i++){
    try{
      const r = await fetch('http://127.0.0.1:'+port+'/json/list');
      const list = await r.json();
      const page = list.find(t=>t.type==='page');
      if(page && page.webSocketDebuggerUrl){ wsUrl=page.webSocketDebuggerUrl; break; }
    }catch(e){}
    await new Promise(r=>setTimeout(r,150));
  }
  if(!wsUrl) throw new Error('no devtools target: '+err.slice(0,400));
  const ws = new WebSocket(wsUrl);
  await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=e=>rej(new Error('ws error'));});
  let id=0; const pending=new Map(); const events=[];
  ws.onmessage = ev=>{
    const msg = JSON.parse(ev.data);
    if(msg.id && pending.has(msg.id)){ const p=pending.get(msg.id); pending.delete(msg.id); msg.error?p.rej(new Error(JSON.stringify(msg.error))):p.res(msg.result); }
    else if(msg.method) events.push(msg);
  };
  function send(method,params={}){
    const mid=++id;
    return new Promise((res,rej)=>{pending.set(mid,{res,rej});ws.send(JSON.stringify({id:mid,method,params}));});
  }
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  const errors=[];
  function collect(){
    for(const m of events.splice(0)){
      if(m.method==='Runtime.exceptionThrown'){
        const d=m.params.exceptionDetails;
        errors.push('EXCEPTION: '+(d.exception&&d.exception.description?d.exception.description.split('\n')[0]:d.text)+' @'+(d.url||'')+':'+d.lineNumber);
      }
      if(m.method==='Runtime.consoleAPICalled' && m.params.type==='error'){
        errors.push('CONSOLE.ERROR: '+m.params.args.map(a=>a.value||a.description||'').join(' '));
      }
      if(m.method==='Log.entryAdded' && m.params.entry.level==='error'){
        errors.push('LOG.ERROR: '+m.params.entry.text+' '+(m.params.entry.url||''));
      }
    }
    return errors;
  }
  async function goto(url){
    const loaded=new Promise(res=>{
      const t=setInterval(()=>{ const i=events.findIndex(e=>e.method==='Page.loadEventFired'); if(i>=0){clearInterval(t);res();} },50);
      setTimeout(()=>{clearInterval(t);res();},20000);
    });
    await send('Page.navigate',{url});
    await loaded;
    await new Promise(r=>setTimeout(r,400));
  }
  async function evalJs(expr,awaitPromise=false){
    const r = await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise,userGesture:true});
    if(r.exceptionDetails) throw new Error('eval: '+(r.exceptionDetails.exception&&r.exceptionDetails.exception.description||r.exceptionDetails.text));
    return r.result.value;
  }
  async function shot(path,fullPage=true){
    let clip=null;
    if(fullPage){
      const m = await send('Page.getLayoutMetrics');
      const h = Math.ceil(m.cssContentSize.height), w=Math.ceil(m.cssContentSize.width);
      clip={x:0,y:0,width:Math.min(w,1400),height:Math.min(h,6000),scale:1};
      await send('Emulation.setDeviceMetricsOverride',{width:1400,height:Math.min(h,6000),deviceScaleFactor:1,mobile:false});
      await new Promise(r=>setTimeout(r,250));
    }
    const params={format:'png'};
    if(clip){params.captureBeyondViewport=true;params.clip=clip;}
    const r = await send('Page.captureScreenshot',params);
    fs.writeFileSync(path, Buffer.from(r.data,'base64'));
    if(fullPage) await send('Emulation.clearDeviceMetricsOverride');
    return path;
  }
  async function close(){ try{ws.close();}catch(e){} chrome.kill('SIGKILL'); }
  return {send,evalJs,goto,shot,close,collect,errors};
}
module.exports={launch};
