const {launch}=require('./cdp');
const fs=require('fs');
const exp=JSON.parse(fs.readFileSync('.','utf8'));
const TAGMAP={change:'change',anomaly:'anomaly',volatility:'volatility',gap:'gap',benchmark:'benchmark'};
function parseNum(t){
  if(t===null||t===undefined)return null;
  let s=String(t).trim();
  let sign=1;
  if(/^(fell|انخفض|down)/i.test(s)) sign=-1;
  const m=s.replace(/[,\u066C]/g,'').match(/-?\d+(\.\d+)?/);
  return m?sign*parseFloat(m[0]):null;
}
(async()=>{
  const b=await launch({port:9336});
  const rows=[];
  try{
    await b.goto('file://.');
    await b.evalJs("window.__APP__.STATE.lang='en';window.__APP__.show('analyses')");
    await new Promise(r=>setTimeout(r,600));
    for(const c of exp.checks){
      let printed=null, where='';
      if(c.kind==='basket'||c.kind==='basket_prev'){
        await b.evalJs("window.__APP__.STATE.sim.id='basket';window.__APP__.STATE.sim.p={iso:'EGY',horizon:12,target:0};window.__APP__.show('sim')");
        await new Promise(r=>setTimeout(r,300));
        const txt=await b.evalJs("Array.prototype.map.call(document.querySelectorAll('#screen-sim .kpi'),function(k){return k.querySelector('.l').textContent+'='+k.querySelector('.v').textContent;}).join(' || ')");
        const parts=txt.split(' || ');
        const want=c.kind==='basket'?'Basket cost, latest month':'Same basket 12 months earlier';
        const seg=parts.find(p=>p.startsWith(want));
        printed=parseNum(seg?seg.split('=')[1]:null); where='sim:basket';
        await b.evalJs("window.__APP__.show('analyses')");
      } else if(c.kind==='zero'||c.kind==='convfix'){
        const needle=c.kind==='zero'?'zero between 467':'19%';
        const n=await b.evalJs("(function(){var a=window.__APP__.ANALYSES.filter(function(x){return x.sec==='dq';});var hit=a.filter(function(x){return x.title.en.indexOf('"+needle+"')>=0;})[0];return hit?hit.n:-1;})()");
        if(n>0){
          printed=await b.evalJs("(function(){var e=document.querySelector('.an[data-n=\""+n+"\"] .fig');return e?e.textContent:null;})()");
          where='analysis #'+n;
        }
        printed=parseNum(printed);
      } else {
        const tag=TAGMAP[c.kind];
        const cm=c.cm.replace(/'/g,"\\'");
        const n=await b.evalJs("(function(){var a=window.__APP__.ANALYSES.filter(function(x){return x.iso==='"+c.iso+"'&&x.cm==='"+cm+"'&&x.tag==='"+tag+"'"+(c.kind==='change'?"&&x.months==="+c.months:'')+";});return a.length?a[0].n:-1;})()");
        if(n>0){
          const t=await b.evalJs("(function(){var e=document.querySelector('.an[data-n=\""+n+"\"] .fig');return e?e.textContent:null;})()");
          printed=parseNum(t); where='analysis #'+n;
        }
      }
      const ok = printed!==null && Math.abs(printed-c.expected) <= Math.max(Math.abs(c.expected)*0.005,0.06);
      rows.push({label:c.label,expected:c.expected,printed,ok,where});
    }
    const errs=b.collect();
    const pass=rows.filter(r=>r.ok).length;
    console.log('checks',rows.length,'pass',pass,'fail',rows.length-pass);
    rows.filter(r=>!r.ok).forEach(r=>console.log('  FAIL',r.label,'expected',r.expected,'printed',r.printed,r.where));
    fs.writeFileSync('.',JSON.stringify({rows,errors:errs,pass,total:rows.length},null,1));
    console.log('js errors',errs.length);
  }catch(e){ console.log('FAIL',e.message); }
  await b.close();
})();
