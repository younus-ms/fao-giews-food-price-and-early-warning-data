const {launch}=require('./cdp');
(async()=>{
  const b=await launch({port:9333});
  try{
    await b.goto('file://.');
    const info=await b.evalJs(`(function(){
      return {ready:document.documentElement.getAttribute('data-ready'),
              analyses:window.__APP__?window.__APP__.countAnalyses():null,
              sims:window.__APP__?window.__APP__.SIMS.length:null,
              series:window.__SNAP__.series.length,
              cards:document.querySelectorAll('.an').length,
              kpis:document.querySelectorAll('.kpi').length,
              expl:document.querySelectorAll('details.explain').length};
    })()`);
    console.log('INFO',JSON.stringify(info));
    const errs=b.collect();
    console.log('ERRORS',errs.length, errs.slice(0,10).join('\n'));
  }catch(e){ console.log('FAIL',e.message); }
  await b.close();
})();
