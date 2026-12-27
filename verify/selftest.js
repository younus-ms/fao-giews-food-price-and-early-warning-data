const {launch}=require('./cdp');
const fs=require('fs');
const TEST=`(async function(){
  var errors=[]; var actions=0;
  window.addEventListener('error',function(e){errors.push('window.onerror: '+e.message+' @'+(e.filename||'')+':'+e.lineno);});
  window.addEventListener('unhandledrejection',function(e){errors.push('unhandled rejection: '+e.reason);});
  function wait(ms){return new Promise(function(r){setTimeout(r,ms);});}
  async function click(elm){ if(!elm)return; elm.click(); actions++; await wait(12); }
  async function setSel(sel,val){ var e=document.querySelector(sel); if(!e)return; e.value=val; e.dispatchEvent(new Event('change',{bubbles:true})); actions++; await wait(12); }
  async function setNum(sel,val){ var e=document.querySelector(sel); if(!e)return; e.value=val; e.dispatchEvent(new Event('change',{bubbles:true})); actions++; await wait(12); }
  async function openAllExplains(root){
    var list=Array.prototype.slice.call(document.querySelectorAll((root||'')+' details.explain'));
    for(var i=0;i<list.length;i++){ var s=list[i].querySelector('summary'); if(s){ s.click(); actions++; } }
    await wait(20);
    var open=document.querySelectorAll((root||'')+' details.explain[open]').length;
    for(var j=0;j<list.length;j++){ var s2=list[j].querySelector('summary'); if(s2&&list[j].open){ s2.click(); actions++; } }
    return open;
  }
  var langs=['en','ar'];
  var tabs=['overview','series','compare','sim','analyses','sources'];
  var report={langs:{},actions:0,opens:0};
  for(var li=0;li<langs.length;li++){
    var lang=langs[li];
    await click(document.querySelector('.langbar button[data-lang="'+lang+'"]'));
    var langInfo={screens:{},explains:0};
    for(var ti=0;ti<tabs.length;ti++){
      var tab=tabs[ti];
      await click(document.querySelector('nav.tabs button[data-tab="'+tab+'"]'));
      var info={};
      if(tab==='series'){
        var isos=Array.prototype.map.call(document.querySelectorAll('#s-iso option'),function(o){return o.value;});
        for(var i=0;i<isos.length;i++){
          await setSel('#s-iso',isos[i]);
          var cms=Array.prototype.slice.call(document.querySelectorAll('#s-cm option')).map(function(o){return o.value;});
          for(var k=0;k<Math.min(cms.length,4);k++){ await setSel('#s-cm',cms[k]); }
          var mks=Array.prototype.slice.call(document.querySelectorAll('#s-mk option')).map(function(o){return o.value;});
          for(var m=0;m<Math.min(mks.length,3);m++){ await setSel('#s-mk',mks[m]); }
        }
        var bases=['real','local','usd'];
        for(var b=0;b<bases.length;b++){ await setSel('#s-basis',bases[b]); }
        info.countries=isos.length;
      }
      if(tab==='compare'){
        var ccms=Array.prototype.slice.call(document.querySelectorAll('#c-cm option')).map(function(o){return o.value;});
        for(var c2=0;c2<Math.min(ccms.length,6);c2++){ await setSel('#c-cm',ccms[c2]); }
        var cbs=['real','local','usd'];
        for(var cb=0;cb<cbs.length;cb++){ await setSel('#c-basis',cbs[cb]); }
        var nboxes=document.querySelectorAll('#c-countries input[type=checkbox]').length;
        for(var bx=0;bx<nboxes;bx++){
          var cur=document.querySelectorAll('#c-countries input[type=checkbox]');
          if(cur[bx]){ cur[bx].click(); actions++; await wait(10); }
        }
        var nboxes2=document.querySelectorAll('#c-countries input[type=checkbox]').length;
        for(var bx2=0;bx2<nboxes2;bx2++){
          var cur2=document.querySelectorAll('#c-countries input[type=checkbox]');
          if(cur2[bx2]&&!cur2[bx2].checked){ cur2[bx2].click(); actions++; await wait(10); }
        }
        info.boxes=nboxes;
        info.selected=document.querySelectorAll('#c-countries input[type=checkbox]:checked').length;
      }
      if(tab==='sim'){
        var simBtns=Array.prototype.slice.call(document.querySelectorAll('#sim-tabs button'));
        for(var sb=0;sb<simBtns.length;sb++){
          await click(document.querySelectorAll('#sim-tabs button')[sb]);
          var ctrls=Array.prototype.slice.call(document.querySelectorAll('#screen-sim [data-cid]'));
          for(var ct=0;ct<ctrls.length;ct++){
            var el2=document.querySelectorAll('#screen-sim [data-cid]')[ct];
            if(!el2)continue;
            if(el2.tagName==='SELECT'){
              var vals=Array.prototype.map.call(el2.options,function(o){return o.value;});
              for(var vv=0;vv<Math.min(vals.length,4);vv++){ await setSel('#screen-sim [data-cid="'+el2.getAttribute('data-cid')+'"]',vals[vv]); }
            } else {
              var id=el2.getAttribute('data-cid');
              await setNum('#screen-sim [data-cid="'+id+'"]', 500);
              await setNum('#screen-sim [data-cid="'+id+'"]', 0);
            }
          }
          info['sim'+sb]=true;
        }
      }
      if(tab==='analyses'){
        var secs=Array.prototype.slice.call(document.querySelectorAll('#a-sec option')).map(function(o){return o.value;});
        for(var s2=0;s2<secs.length;s2++){ await setSel('#a-sec',secs[s2]); }
        await setSel('#a-sec','all');
        var isos2=Array.prototype.slice.call(document.querySelectorAll('#a-iso option')).map(function(o){return o.value;});
        for(var i2=0;i2<isos2.length;i2++){ await setSel('#a-iso',isos2[i2]); }
        await setSel('#a-iso','all');
        var q=document.querySelector('#a-q');
        if(q){ q.value='wheat'; q.dispatchEvent(new Event('input',{bubbles:true})); actions++; await wait(30);
               q.value=''; q.dispatchEvent(new Event('input',{bubbles:true})); actions++; await wait(30); }
        info.cards=document.querySelectorAll('#screen-analyses .an').length;
        info.sections=secs.length; info.countries=isos2.length;
      }
      var opened=await openAllExplains('#screen-'+tab);
      langInfo.explains+=opened;
      langInfo.screens[tab]=info;
    }
    report.langs[lang]=langInfo;
  }
  report.actions=actions;
  report.errors=errors;
  report.analysisCount=window.__APP__.countAnalyses();
  return report;
})()`;
(async()=>{
  const b=await launch({port:9337});
  try{
    await b.goto('file://.');
    const r=await b.evalJs(TEST,true);
    const jsErr=b.collect();
    console.log(JSON.stringify(r,null,1).slice(0,2500));
    console.log('CDP-LEVEL ERRORS',jsErr.length, jsErr.slice(0,5).join('\n'));
    fs.writeFileSync('.',JSON.stringify({report:r,cdpErrors:jsErr},null,1));
  }catch(e){ console.log('FAIL',e.message); }
  await b.close();
})();
