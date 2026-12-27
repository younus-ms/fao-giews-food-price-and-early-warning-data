const {launch}=require('./cdp');
(async()=>{
  const b=await launch({port:9334});
  const out='.';
  try{
    await b.goto('file://.');
    const tabs=['overview','series','compare','sim','analyses','sources'];
    for(const t of tabs){
      await b.evalJs(`window.__APP__.show('${t}')`);
      await new Promise(r=>setTimeout(r,300));
      const c=await b.evalJs(`({tab:'${t}',an:document.querySelectorAll('.an').length,cards:document.querySelectorAll('.card').length,svg:document.querySelectorAll('svg').length,expl:document.querySelectorAll('details.explain').length,txt:document.querySelector('#screen-${t}').textContent.length})`);
      console.log(JSON.stringify(c));
      await b.shot(out+'en-'+t+'.png',false);
    }
    await b.evalJs(`document.querySelector('.langbar button[data-lang=ar]').click()`);
    await new Promise(r=>setTimeout(r,400));
    for(const t of ['overview','analyses','sources']){
      await b.evalJs(`window.__APP__.show('${t}')`);
      await new Promise(r=>setTimeout(r,300));
      await b.shot(out+'ar-'+t+'.png',false);
    }
    const dir=await b.evalJs(`document.documentElement.dir+'|'+document.documentElement.lang+'|'+document.querySelectorAll('.an').length`);
    console.log('AR',dir);
    console.log('ERRORS',b.collect().slice(0,10).join('\n'));
  }catch(e){ console.log('FAIL',e.message); }
  await b.close();
})();
