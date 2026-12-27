/* UI: i18n, SVG charts, screens. No libraries. */
'use strict';
var STATE={lang:'en',tab:'overview',
  series:{iso:'EGY',cm:'Wheat (flour)',market:'',basis:'real'},
  cmp:{cm:'Wheat (flour)',basis:'real',isos:['EGY','SAU','JOR','LBN','YEM']},
  sim:{id:'basket',p:{}},
  an:{sec:'all',iso:'all',q:''}};
function currentLang(){return STATE.lang;}
function T(en,ar){return STATE.lang==='ar'?ar:en;}
function L2(o){return o?(STATE.lang==='ar'?o.ar:o.en):'';}
function el(id){return document.getElementById(id);}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

/* ---------- charts ---------- */
var PAL=['#1f6b4a','#a8321f','#2a5f9e','#8a5a12','#6b3f8a','#0f766e','#7a6a1f','#8f2b5c'];
function svgLine(opts){
  var w=opts.width||760, h=opts.height||280, m={l:64,r:18,t:14,b:32};
  var all=[];
  (opts.series||[]).forEach(function(s){s.points.forEach(function(p){all.push(p);});});
  if(!all.length)return '<div class="note">'+T('No data for this selection.','لا توجد بيانات لهذا الاختيار.')+'</div>';
  var xs=all.map(function(p){return p.x;}), ys=all.map(function(p){return p.y;});
  var x0=Math.min.apply(null,xs), x1=Math.max.apply(null,xs);
  var y0=Math.min.apply(null,ys), y1=Math.max.apply(null,ys);
  if(opts.zeroBase){ y0=Math.min(0,y0); }
  if(y1===y0){y1=y0+1;}
  var pad=(y1-y0)*0.08; if(!opts.noPad){y1+=pad; if(!opts.zeroBase)y0-=pad;}
  var X=function(x){return m.l+(x-x0)/(x1-x0||1)*(w-m.l-m.r);};
  var Y=function(y){return h-m.b-(y-y0)/(y1-y0)*(h-m.t-m.b);};
  var out='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img">';
  var ticks=5;
  var ydp=opts.yDp;
  if(ydp===undefined){ var rng=y1-y0; ydp = rng>=100?0:(rng>=10?1:2); }
  for(var i=0;i<=ticks;i++){
    var yv=y0+(y1-y0)*i/ticks, yy=Y(yv);
    out+='<line class="gridline" x1="'+m.l+'" y1="'+yy.toFixed(1)+'" x2="'+(w-m.r)+'" y2="'+yy.toFixed(1)+'"/>';
    out+='<text class="axis" x="'+(m.l-6)+'" y="'+(yy+3.5).toFixed(1)+'" text-anchor="end">'+num(yv,ydp)+'</text>';
  }
  var xt=opts.xTicks||6;
  var uniq=[]; var seenX={};
  all.forEach(function(p){ if(!seenX[p.x]){seenX[p.x]=1;uniq.push(p);} });
  uniq.sort(function(a,b){return a.x-b.x;});
  var pick=[];
  if(uniq.length<=xt){pick=uniq;}
  else { for(var ti=0;ti<xt;ti++){ pick.push(uniq[Math.round(ti*(uniq.length-1)/(xt-1))]); } }
  var seen={}, lastEnd=-1e9;
  pick.forEach(function(p){
    if(seen[p.x])return; seen[p.x]=1;
    var px=X(p.x);
    var halfW=String(p.label).length*3.4+6;
    if(px-halfW < lastEnd+4) return;
    lastEnd=px+halfW;
    out+='<text class="axis" x="'+px.toFixed(1)+'" y="'+(h-m.b+14)+'" text-anchor="middle">'+p.label+'</text>';
  });
  if(opts.threshold!==undefined&&opts.threshold!==null){
    var ty=Y(opts.threshold);
    out+='<line x1="'+m.l+'" y1="'+ty.toFixed(1)+'" x2="'+(w-m.r)+'" y2="'+ty.toFixed(1)+'" stroke="#a8321f" stroke-width="1.2" stroke-dasharray="5 4"/>';
    out+='<text class="axis" x="'+(w-m.r)+'" y="'+(ty-4).toFixed(1)+'" text-anchor="end" fill="#a8321f">'+num(opts.threshold,0)+'%</text>';
  }
  (opts.series||[]).forEach(function(s,si){
    var col=s.color||PAL[si%PAL.length];
    var d='',started=false;
    s.points.forEach(function(p){
      if(p.y===null){started=false;return;}
      d+=(started?'L':'M')+X(p.x).toFixed(1)+' '+Y(p.y).toFixed(1)+' ';
      started=true;
    });
    out+='<path d="'+d.trim()+'" fill="none" stroke="'+col+'" stroke-width="'+(s.width||1.9)+'" stroke-linejoin="round" stroke-linecap="round"'+(s.dash?' stroke-dasharray="6 4"':'')+'/>';
    if(opts.points){
      s.points.forEach(function(p){ if(p.y!==null) out+='<circle cx="'+X(p.x).toFixed(1)+'" cy="'+Y(p.y).toFixed(1)+'" r="2" fill="'+col+'"/>'; });
    }
  });
  if(opts.ymBreak!==null&&opts.ymBreak!==undefined){
    var bx=X(opts.ymBreak);
    if(bx>=m.l&&bx<=w-m.r) out+='<line x1="'+bx.toFixed(1)+'" y1="'+m.t+'" x2="'+bx.toFixed(1)+'" y2="'+(h-m.b)+'" stroke="#9aa39a" stroke-width="1" stroke-dasharray="3 4"/>';
  }
  out+='</svg>';
  return out;
}
function chartFromPairs(pairs,opts){
  opts=opts||{};
  var pts=pairs.map(function(p){return {x:p[0],y:p[1],label:(p[0]>190000?fmtMonthShort(p[0],currentLang()):String(p[0]))};});
  return svgLine({series:[{points:pts,color:opts.color}],height:opts.height,width:opts.width,yDp:opts.yDp,points:opts.points,threshold:opts.threshold,zeroBase:opts.zeroBase,ymBreak:opts.ymBreak});
}
function sparkline(vals,color){
  if(!vals||vals.length<2)return '';
  var w=150,h=34,min=Math.min.apply(null,vals),max=Math.max.apply(null,vals);
  if(max===min)max=min+1;
  var d='';
  vals.forEach(function(v,i){ d+=(i?'L':'M')+(i/(vals.length-1)*w).toFixed(1)+' '+(h-2-(v-min)/(max-min)*(h-4)).toFixed(1)+' '; });
  return '<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" aria-hidden="true"><path d="'+d.trim()+'" fill="none" stroke="'+(color||'#1f6b4a')+'" stroke-width="1.4"/></svg>';
}
function legend(items){
  return '<div class="legend">'+items.map(function(it){return '<span><i style="background:'+it.color+'"></i>'+esc(it.name)+'</span>';}).join('')+'</div>';
}

/* ---------- explanation blocks ---------- */
function explain(o){
  /* o:{what:[en,ar], analogy:[en,ar], source:[en,ar], why:[en,ar]} */
  return '<details class="explain"><summary>'+T('Plain explanation','شرح مبسط')+'</summary><div class="body"><dl>'
   +'<dt>'+T('What it measures','ما يقيسه')+'</dt><dd>'+esc(L2({en:o.what[0],ar:o.what[1]}))+'</dd>'
   +'<dt>'+T('Everyday analogy','تشبيه من الحياة')+'</dt><dd>'+esc(L2({en:o.analogy[0],ar:o.analogy[1]}))+'</dd>'
   +'<dt>'+T('Where the numbers come from','من أين تأتي الأرقام')+'</dt><dd>'+esc(L2({en:o.source[0],ar:o.source[1]}))+'</dd>'
   +'<dt>'+T('Why it matters','لماذا يهم')+'</dt><dd>'+esc(L2({en:o.why[0],ar:o.why[1]}))+'</dd>'
   +'</dl></div></details>';
}

/* ---------- small builders ---------- */
function opt(v,label,sel){return '<option value="'+esc(v)+'"'+(String(sel)===String(v)?' selected':'')+'>'+esc(label)+'</option>';}
function isoNum(s){ s=String(s); return /[\u0600-\u06FF]/.test(s)?s:'<span dir="ltr" style="unicode-bidi:isolate">'+s+'</span>'; }
function chSpan(v,dp){
  if(v===null||v===undefined||!isFinite(v))return '<span class="flat">—</span>';
  var c=v>1?'up':(v<-1?'down':'flat');
  return '<span class="'+c+'" dir="ltr" style="unicode-bidi:isolate">'+pctTxt(v,dp===undefined?1:dp)+'</span>';
}
function countriesSorted(){
  var order={1:0,2:1,3:2,9:3};
  return COUNTRIES.slice().sort(function(a,b){
    if(order[a.tier]!==order[b.tier])return order[a.tier]-order[b.tier];
    return a.en<b.en?-1:1;
  });
}
function countryOpts(sel){return countriesSorted().filter(function(c){return c.i!=='IPS';}).map(function(c){return opt(c.i,cName(c.i,currentLang()),sel);}).join('');}
function commodityOpts(iso,sel){
  var list=commoditiesOf(iso).sort(function(a,b){
    var ia=STAPLE_ORDER.indexOf(a), ib=STAPLE_ORDER.indexOf(b);
    if(ia<0)ia=999; if(ib<0)ib=999;
    if(ia!==ib)return ia-ib;
    return a<b?-1:1;
  });
  return list.map(function(c){return opt(c,cmName({cm:c},currentLang()),sel);}).join('');
}
function marketOpts(iso,cm,sel){
  var list=(BY_C_CM[iso+'|'+cm]||[]).map(function(s){return s.m;}).filter(function(v,i,a){return a.indexOf(v)===i;}).sort();
  return list.map(function(m){return opt(m,m,sel);}).join('');
}

/* ---------- overview ---------- */
function renderOverview(){
  var domSeries=SERIES.filter(function(s){return s.c!=='IPS';});
  var countriesUsed={};domSeries.forEach(function(s){countriesUsed[s.c]=1;});
  var latest=DATA.meta.latest_month;
  var alertsHi=0,alertsMd=0;
  Object.keys(countriesUsed).forEach(function(iso){
    ewScan(iso).forEach(function(x){ if(x.a.dev>=ALERT_HI)alertsHi++; else if(x.a.dev>=ALERT_MD)alertsMd++; });
  });
  var h='';
  h+='<div class="grid g4">'
   +kpi(String(domSeries.length),T('Domestic series in the snapshot','سلسلة محلية في اللقطة'),T('of '+DATA.meta.series_domestic_api+' in the source','من '+DATA.meta.series_domestic_api+' في المصدر'))
   +kpi(String(Object.keys(countriesUsed).length),T('Countries','بلدًا'),T('Egypt first, then neighbours','مصر أولًا ثم الجيران'))
   +kpi(num(DATA.meta.points,0),T('Monthly price points','نقطة سعرية شهرية'),T('all published, none interpolated','كلها منشورة ولا شيء مُستكمل'))
   +kpi(fmtMonth(latest,currentLang()),T('Latest month in the data','آخر شهر في البيانات'),T('retrieved '+DATA.meta.retrieved,'سُحبت في '+DATA.meta.retrieved))
   +'</div>';
  h+='<div class="grid g4" style="margin-top:12px">'
   +kpi(String(ANALYSES.length),T('Numbered analyses','تحليلًا مرقمًا'),T('in '+SECTIONS.length+' sections','في '+SECTIONS.length+' أقسام'))
   +kpi(String(alertsHi),T('High early-warning alerts','إنذار مبكر مرتفع'),T('≥ +'+ALERT_HI+'% vs 5-year seasonal norm','≥ +'+ALERT_HI+'% عن المعدل الموسمي الخمسي'),'up')
   +kpi(String(alertsMd),T('Medium alerts','إنذار متوسط'),T('≥ +'+ALERT_MD+'%','≥ +'+ALERT_MD+'%'),'')
   +kpi(String(SIMS.length),T('Simulations','محاكاة'),T('each with a reverse calculation','كل واحدة بحساب عكسي'))
   +'</div>';
  h+=explain({what:['The four counters on top are the size of what this app holds: how many price series, for how many countries, how many monthly observations, and which month the data reaches. The second row counts what the app does with it.','العدّادات الأربعة أعلاه حجم ما يحمله التطبيق: عدد السلاسل، وعدد البلدان، وعدد المشاهدات الشهرية، والشهر الذي تصل إليه البيانات. والصف الثاني يعدّ ما يفعله التطبيق بها.'],
    analogy:['Think of a market ledger: the first row says how many pages and how recent the last entry; the second row says how many calculations were made from those pages.','تخيّل دفتر أسعار سوق: الصف الأول يقول عدد الصفحات وحداثة آخر قيد، والصف الثاني يقول كم حسابًا أُجري من تلك الصفحات.'],
    source:['FAO GIEWS Food Price Monitoring and Analysis (FPMA) tool API, pulled '+DATA.meta.retrieved+'. Every counter is computed at page load from the embedded snapshot.','واجهة أداة FPMA التابعة لنظام GIEWS بمنظمة الأغذية والزراعة، سُحبت في '+DATA.meta.retrieved+'. كل عدّاد يُحسب عند فتح الصفحة من اللقطة المدمجة.'],
    why:['It tells you at a glance whether you are looking at a broad dataset or a thin slice, and whether the data is current enough to act on.','يقول لك بنظرة واحدة هل تنظر إلى مجموعة واسعة أم شريحة رقيقة، وهل البيانات حديثة بما يكفي للعمل عليها.']});

  /* Egypt table */
  var egy=BY_C['EGY']||[];
  var rows=egy.map(function(s){
    var f=fieldFor(s);
    var L1=lastObs(s,f), Ln=lastObs(s,'local');
    var c12=null,c60=null,cusd=null;
    if(L1){ var a=valAt(s,addMonths(L1.ym,-12),f); if(a!==null)c12=pct(a,L1.v);
            var b=valAt(s,addMonths(L1.ym,-60),f); if(b!==null)c60=pct(b,L1.v); }
    var l0=lastObs(s,'local'), u0=lastObs(s,'usd');
    if(l0&&u0){ var la=valAt(s,addMonths(l0.ym,-12),'local'), ua=valAt(s,addMonths(u0.ym,-12),'usd');
      if(la!==null&&ua!==null)cusd=pct(ua,u0.v); }
    return {s:s,f:f,L1:L1,Ln:Ln,c12:c12,c60:c60,cusd:cusd};
  }).sort(function(a,b){return (b.c12===null?-999:b.c12)-(a.c12===null?-999:a.c12);});
  h+='<div class="card" style="margin-top:14px"><h3><span>'+T('Egypt — every commodity the source carries','مصر — كل سلعة يحملها المصدر')+'</span><span class="pill">16 CAPMAS national-average series</span></h3>';
  h+='<div class="scroll"><table><thead><tr><th>'+T('Commodity','السلعة')+'</th><th class="num">'+T('Latest price','آخر سعر')+'</th><th class="num">'+T('Month','الشهر')+'</th><th class="num">'+T('12-month real change','التغيّر الحقيقي 12 شهرًا')+'</th><th class="num">'+T('5-year real change','التغيّر الحقيقي 5 سنوات')+'</th><th class="num">'+T('12-month USD change','التغيّر بالدولار 12 شهرًا')+'</th><th>'+T('Basis','الأساس')+'</th><th></th></tr></thead><tbody>';
  rows.forEach(function(r){
    h+='<tr><td>'+esc(cmName(r.s,currentLang()))+'</td><td class="num"><span dir="ltr" style="unicode-bidi:isolate">'+num(r.Ln?r.Ln.v:null)+' '+esc(r.s.cur)+'/'+esc(r.s.un)+'</span></td>'
      +'<td class="num">'+fmtMonth(r.L1?r.L1.ym:0,currentLang())+'</td><td class="num">'+chSpan(r.c12)+'</td><td class="num">'+chSpan(r.c60)+'</td><td class="num">'+chSpan(r.cusd)+'</td>'
      +'<td><span class="tag">'+(r.f==='real'?T('real','حقيقي'):T('nominal','اسمي'))+'</span></td><td>'+sparkline(windowVals(r.s,r.f,addMonths((r.L1?r.L1.ym:202601),-60),(r.L1?r.L1.ym:202601)).map(function(x){return x.v;}).filter(function(v){return v!==null;}))+'</td></tr>';
  });
  h+='</tbody></table></div>';
  h+=explain({what:['One row per Egyptian series: the latest published price, its month, and three changes — 12 months and 5 years in real terms, and 12 months in US dollars. The sparkline shows the last five years of the same series.','صف لكل سلسلة مصرية: آخر سعر منشور وشهره وثلاثة تغيّرات — 12 شهرًا و5 سنوات بالقيم الحقيقية، و12 شهرًا بالدولار. والمخطط الصغير يعرض السنوات الخمس الأخيرة للسلسلة نفسها.'],
    analogy:['Like reading a shop receipt three ways: the price tag, the price compared with your salary, and the price compared with what foreigners pay.','مثل قراءة فاتورة متجر بثلاث طرق: السعر المكتوب، والسعر مقابل راتبك، والسعر مقابل ما يدفعه الأجانب.'],
    source:['Each row is one FAO GIEWS FPMA series for Egypt, all from CAPMAS national averages, monthly, latest month '+fmtMonth(DATA.meta.latest_month,currentLang())+'. Real values are the source\'s own deflated series.','كل صف سلسلة FPMA لمصر، جميعها متوسطات وطنية من الجهاز المركزي للتعبئة العامة والإحصاء، شهرية، وآخر شهر '+fmtMonth(DATA.meta.latest_month,currentLang())+'. والقيم الحقيقية هي سلسلة المصدر المعدّلة.'],
    why:['Sorting by the real 12-month change tells you which food got more expensive relative to everything else, which is the question a household budget actually asks.','الترتيب حسب التغيّر الحقيقي لـ12 شهرًا يقول أي غذاء أصبح أغلى قياسًا إلى كل شيء آخر، وهو السؤال الذي تطرحه ميزانية الأسرة فعلًا.']});
  h+='</div>';

  /* Egypt chart: real index */
  var egCm=['Wheat (flour)','Rice (unpackaged)','Sugar','Beef meat'];
  var ser=[],firstYm=null;
  egCm.forEach(function(cm,i){
    var s=pickSeries('EGY',cm); if(!s)return;
    var f=fieldFor(s);
    var base=null,pts=[];
    var from=addMonths(DATA.meta.latest_month,-71);
    s.p.forEach(function(r){
      if(r[0]<from)return;
      var v=r[F[f]]; if(v===null||v===undefined)return;
      if(base===null)base=v;
      pts.push({x:r[0],y:v/base*100,label:fmtMonthShort(r[0],currentLang())});
    });
    if(base)ser.push({name:cmName(s,currentLang()),points:pts,color:PAL[i%PAL.length]});
  });
  h+='<div class="card" style="margin-top:14px"><h3><span>'+T('Egypt: real price index, first month in the window = 100','مصر: مؤشر السعر الحقيقي، أول شهر في النافذة = 100')+'</span><span class="pill">'+T('last 72 months','آخر 72 شهرًا')+'</span></h3>';
  h+=svgLine({series:ser,height:300,width:900,xTicks:6,yDp:0});
  h+=legend(ser.map(function(s){return {name:s.name,color:s.color};}));
  h+=explain({what:['Each line is one food, rebased to 100 at the first month shown, using the inflation-adjusted price. A line at 150 means that food costs half again as much in purchasing power as it did then.','كل خط غذاء واحد، مُعاد تأسيسه على 100 عند أول شهر معروض، باستخدام السعر المعدّل بالتضخم. خط عند 150 يعني أن الغذاء يكلف نصف ضعف ما كان عليه بالقدرة الشرائية.'],
    analogy:['Like comparing runners from the same starting line: the index removes the different price levels so only the race matters.','مثل مقارنة عدّائين من خط بداية واحد: المؤشر يلغي اختلاف مستويات الأسعار فلا يبقى إلا السباق.'],
    source:['Real prices from the source\'s deflated series for Egypt (CAPMAS), monthly. Missing months are gaps in the line, not zeros.','الأسعار الحقيقية من السلاسل المعدّلة لمصر (الجهاز المركزي)، شهرية. الأشهر الغائبة فجوات في الخط وليست أصفارًا.'],
    why:['It separates a food that is getting expensive from a currency that is getting cheap: if all four lines rise together, the cause is common, not agricultural.','يفصل بين غذاء يغلو وعملة ترخص: إذا ارتفعت الخطوط الأربعة معًا فالسبب مشترك لا زراعي.']});
  h+='</div>';

  /* regional alert table */
  var regRows=[];
  countriesSorted().forEach(function(c){
    if(c.i==='IPS')return;
    var scan=ewScan(c.i); if(!scan.length)return;
    var hi=scan.filter(function(x){return x.a.dev>=ALERT_HI;}).length;
    var md=scan.filter(function(x){return x.a.dev>=ALERT_MD&&x.a.dev<ALERT_HI;}).length;
    var top=scan[0];
    regRows.push({c:c,hi:hi,md:md,top:top,n:scan.length});
  });
  regRows.sort(function(a,b){return b.hi-a.hi||b.md-a.md||b.top.a.dev-a.top.a.dev;});
  h+='<div class="card" style="margin-top:14px"><h3><span>'+T('Early warning by country','الإنذار المبكر حسب البلد')+'</span><span class="pill">'+T('rule: ≥ +15% / +30% vs 5-year same-month average','القاعدة: ≥ +15% / +30% عن متوسط الشهر نفسه في 5 سنوات')+'</span></h3>';
  h+='<div class="scroll"><table><thead><tr><th>'+T('Country','البلد')+'</th><th class="num">'+T('High','مرتفع')+'</th><th class="num">'+T('Medium','متوسط')+'</th><th class="num">'+T('Series screened','سلاسل مفحوصة')+'</th><th>'+T('Largest anomaly','أكبر شذوذ')+'</th><th class="num">'+T('Level','المستوى')+'</th></tr></thead><tbody>';
  regRows.forEach(function(r){
    h+='<tr><td>'+esc(cName(r.c.i,currentLang()))+'</td><td class="num">'+r.hi+'</td><td class="num">'+r.md+'</td><td class="num">'+r.n+'</td>'
     +'<td>'+esc(cmName(r.top.s,currentLang()))+' — '+esc(r.top.s.m)+'</td><td class="num">'+chSpan(r.top.a.dev,0)+'</td></tr>';
  });
  h+='</tbody></table></div>';
  h+=explain({what:['For each country, how many of its series are 15% or 30% above their own seasonal norm in the latest month, and which product is furthest above.','لكل بلد، كم سلسلة تتجاوز معدلها الموسمي بنسبة 15% أو 30% في آخر شهر، وأي منتج أبعد عن معدله.'],
    analogy:['Like a fever chart in a hospital: one patient at 39°C is a case, six patients at 39°C is an outbreak.','مثل لوحة الحرارة في مستشفى: مريض واحد بحرارة 39 مئوية حالة، وستة مرضى بحرارة 39 مئوية وباء.'],
    source:['Computed here from the embedded snapshot: each series\' latest price against the mean of the same calendar month in the five previous years, in real terms where the source provides them.','محسوبة هنا من اللقطة المدمجة: آخر سعر لكل سلسلة مقابل متوسط الشهر الميلادي نفسه في الأعوام الخمسة السابقة، بالقيم الحقيقية حيث يوفرها المصدر.'],
    why:['It turns 1,127 series into a short list of countries worth a closer look, which is the whole point of an early-warning indicator.','يحوّل 1127 سلسلة إلى قائمة قصيرة من البلدان التي تستحق نظرة أقرب، وهذا هو جوهر مؤشر الإنذار المبكر.']});
  h+='</div>';
  el('screen-overview').innerHTML=h;
}
function kpi(v,l,s,tone){
  return '<div class="kpi"><div class="l">'+esc(l)+'</div><div class="v '+(tone||'')+'">'+isoNum(v)+'</div><div class="s">'+esc(s)+'</div></div>';
}

/* ---------- series screen ---------- */
function renderSeries(){
  var st=STATE.series;
  var iso=st.iso, cm=st.cm;
  if(!(BY_C_CM[iso+'|'+cm])){ var l=commoditiesOf(iso); cm=st.cm=l[0]; }
  var list=BY_C_CM[iso+'|'+cm]||[];
  if(!list.length){ el('screen-series').innerHTML='<div class="note warn">'+T('No series.','لا توجد سلاسل.')+'</div>'; return; }
  var s=list.filter(function(x){return x.m===st.market;})[0]||pickSeries(iso,cm);
  st.market=s.m;
  var field=st.basis;
  var L1=lastObs(s,field);
  var h='<div class="toolbar">'
   +'<label class="fld">'+T('Country','البلد')+'<select id="s-iso">'+countryOpts(iso)+'</select></label>'
   +'<label class="fld">'+T('Commodity','السلعة')+'<select id="s-cm">'+commodityOpts(iso,cm)+'</select></label>'
   +'<label class="fld">'+T('Market','السوق')+'<select id="s-mk">'+marketOpts(iso,cm,s.m)+'</select></label>'
   +'<label class="fld">'+T('Price basis','أساس السعر')+'<select id="s-basis">'
     +opt('real',T('Real (inflation-adjusted)','حقيقي (معدّل بالتضخم)'),field)
     +opt('local',T('Nominal, local currency','اسمي، بالعملة المحلية'),field)
     +opt('usd',T('US dollars','بالدولار الأمريكي'),field)+'</select></label>'
   +'<span class="tiny" style="margin-inline-start:auto">'+esc(s.src)+(s.calc?' · '+T('monthly averaged from finer data by FAO','متوسط شهري من بيانات أدق حسب المنظمة'):'')+'</span>'
   +'</div>';
  h+=explain({what:['The four controls pick one published series and one way of pricing it: the nominal local-currency price, the inflation-adjusted price, or the dollar price.','المربعات الأربعة تختار سلسلة منشورة واحدة وطريقة تسعيرها: السعر الاسمي بالعملة المحلية، أو المعدّل بالتضخم، أو بالدولار.'],
    analogy:['Like reading one thermometer in three units: Celsius, the same reading corrected for the room, and the same reading in Fahrenheit.','مثل قراءة مقياس حرارة واحد بثلاث وحدات: مئوية، والقراءة نفسها مصححة للغرفة، والقراءة نفسها بالفهرنهايت.'],
    source:['All options are the series FAO publishes for that country, market and commodity. A country shows only the commodities it actually publishes.','كل الخيارات سلاسل تنشرها المنظمة لذلك البلد والسوق والسلعة. ولا يُعرض للبلد إلا السلع التي ينشرها فعلًا.'],
    why:['Choosing the basis is the difference between "prices rose" and "prices rose faster than everything else", and the two can point in opposite directions.','اختيار الأساس هو الفرق بين "ارتفعت الأسعار" و"ارتفعت أسرع من كل شيء آخر"، وقد يشيران إلى اتجاهين متعاكسين.']});
  h+='<div class="grid g4" style="margin-bottom:12px">';
  var c12=null,c60=null;
  if(L1){var a=valAt(s,addMonths(L1.ym,-12),field); if(a!==null)c12=pct(a,L1.v);
         var b=valAt(s,addMonths(L1.ym,-60),field); if(b!==null)c60=pct(b,L1.v);}
  h+=kpi(L1?num(L1.v)+' '+s.cur:T('—','—'),T('Latest price','آخر سعر'),L1?fmtMonth(L1.ym,currentLang())+' · '+s.un:'');
  h+=kpi(chSpan(c12),T('12-month change','التغيّر خلال 12 شهرًا'),T('basis: ','الأساس: ')+T(field==='real'?'real':(field==='usd'?'US dollars':'nominal'),field==='real'?'حقيقي':(field==='usd'?'دولار':'اسمي')));
  h+=kpi(chSpan(c60),T('5-year change','التغيّر خلال 5 سنوات'),'');
  var g=gaps(s);
  h+=kpi(String(g.count),T('Missing months','أشهر غائبة'),T('longest run '+g.longest,'أطول تتابع '+g.longest));
  h+='</div>';
  var pts=s.p.filter(function(r){return r[F[field]]!==null&&r[F[field]]!==undefined;})
             .map(function(r){return {x:r[0],y:r[F[field]],label:fmtMonthShort(r[0],currentLang())};});
  h+='<div class="card"><h3><span>'+esc(cmName(s,currentLang()))+' — '+esc(s.m)+' ('+esc(cName(iso,currentLang()))+')</span><span class="pill">'+esc(s.cur)+'/'+esc(s.un)+'</span></h3>';
  h+=svgLine({series:[{points:pts,color:PAL[0]}],height:320,width:900,xTicks:7,yDp:(field==='usd'?2:2)});
  h+=explain({what:['The published price of one series over its whole life, in the basis you chose. The line breaks where a month is missing.','السعر المنشور لسلسلة واحدة على مدى عمرها، بالأساس الذي اخترته. ينقطع الخط حيث يغيب شهر.'],
    analogy:['Like a heart-rate strip with the monitor switched off for a few minutes: the flat gap is missing time, not a flat heart.','مثل شريط نبض توقف جهازه دقائق: الفراغ المستوي وقت مفقود لا نبض مستوٍ.'],
    source:['FAO GIEWS FPMA monthly series '+s.u.slice(0,8)+', source '+s.src+'. First published month '+fmtMonth(s.p[0][0],currentLang())+', last '+fmtMonth(s.p[s.p.length-1][0],currentLang())+'.','سلسلة FPMA الشهرية '+s.u.slice(0,8)+'، المصدر '+s.src+'. أول شهر منشور '+fmtMonth(s.p[0][0],currentLang())+' وآخره '+fmtMonth(s.p[s.p.length-1][0],currentLang())+'.'],
    why:['Seeing the whole line prevents the classic error of reading a two-month move as a trend when the same swing happened four times before.','رؤية الخط كاملًا تمنع الخطأ الكلاسيكي بقراءة حركة شهرين كاتجاه وقد حدث نفس التذبذب أربع مرات قبلها.']});
  h+='</div>';
  var last24=s.p.slice(-24).reverse();
  h+='<div class="card" style="margin-top:14px"><h3><span>'+T('Published months (latest 24)','الأشهر المنشورة (آخر 24)')+'</span></h3><div class="scroll" style="max-height:320px"><table><thead><tr><th>'+T('Month','الشهر')+'</th><th class="num">'+T('Nominal','اسمي')+'</th><th class="num">'+T('Real','حقيقي')+'</th><th class="num">USD</th><th class="num">'+T('Month-on-month','شهري')+'</th></tr></thead><tbody>';
  last24.forEach(function(r,i){
    var prev=last24[i+1];
    var mom=(prev&&prev[1]!==null&&r[1]!==null&&prev[1]!==0)?pct(prev[1],r[1]):null;
    h+='<tr><td>'+fmtMonth(r[0],currentLang())+'</td><td class="num">'+(r[1]===null?'—':num(r[1]))+'</td><td class="num">'+(r[2]===null?'—':num(r[2]))+'</td><td class="num">'+(r[3]===null?'—':num(r[3],3))+'</td><td class="num">'+chSpan(mom)+'</td></tr>';
  });
  h+='</tbody></table></div>';
  h+=explain({what:['Every month the source published for this series, with the three price bases side by side and the month-on-month change in nominal terms. A dash is a month the source did not publish.','كل شهر نشره المصدر لهذه السلسلة، بالأساسات الثلاثة جنبًا إلى جنب، والتغيّر الشهري بالأسعار الاسمية. والشرطة شهر لم ينشره المصدر.'],
    analogy:['Like a bank statement: every line is a real transaction, and a missing line is a day with no statement, not a day with no money.','مثل كشف حساب: كل سطر عملية حقيقية، والسطر الغائب يوم بلا كشف لا يوم بلا مال.'],
    source:['The datapoints returned by the FPMA price endpoint for this series, unrounded except for display.','النقاط التي تعيدها واجهة الأسعار لهذه السلسلة، دون تقريب إلا للعرض.'],
    why:['It is the audit trail: any figure elsewhere in the app can be checked against this table.','إنه سجل التدقيق: أي رقم في التطبيق يمكن التحقق منه من هذا الجدول.']});
  h+='</div>';
  if(g.count){
    var miss=g.missing.slice(0,14).map(function(m){return fmtMonth(m,currentLang());}).join('، ');
    h+='<div class="card" style="margin-top:14px"><h3>'+T('Named gaps','الفجوات المذكورة')+'</h3><p class="small">'+T('This series is missing '+g.count+' months inside its published span. First ones: ','هذه السلسلة يغيب عنها '+g.count+' شهرًا داخل مداها المنشور. أولها: ')+esc(miss)+(g.count>14?' …':'')+'</p>'
     +'<p class="tiny">'+T('They are left as gaps. No value in this app is interpolated across them.','تُترك كفجوات. ولا تُستكمل أي قيمة في هذا التطبيق عبرها.')+'</p></div>';
  }
  el('screen-series').innerHTML=h;
  el('s-iso').onchange=function(){STATE.series.iso=this.value;var l=commoditiesOf(this.value);STATE.series.cm=l[0];STATE.series.market='';renderSeries();};
  el('s-cm').onchange=function(){STATE.series.cm=this.value;STATE.series.market='';renderSeries();};
  el('s-mk').onchange=function(){STATE.series.market=this.value;renderSeries();};
  el('s-basis').onchange=function(){STATE.series.basis=this.value;renderSeries();};
}

/* ---------- compare screen ---------- */
function renderCompare(){
  var c=STATE.cmp;
  var h='<div class="toolbar">'
   +'<label class="fld">'+T('Commodity','السلعة')+'<select id="c-cm">'+commodityOpts('EGY',c.cm)+'</select></label>'
   +'<label class="fld">'+T('Basis','الأساس')+'<select id="c-basis">'
     +opt('real',T('Real','حقيقي'),c.basis)+opt('local',T('Nominal','اسمي'),c.basis)+opt('usd',T('US dollars','دولار'),c.basis)+'</select></label>'
   +'<span class="tiny" style="margin-inline-start:auto">'+T('Countries','البلدان')+'</span>'
   +'</div>';
  h+='<div class="card tight" style="margin-bottom:12px"><div class="row" id="c-countries">';
  countriesSorted().forEach(function(cc){
    if(cc.i==='IPS')return;
    var has=pickSeries(cc.i,c.cm);
    if(!has)return;
    var on=c.isos.indexOf(cc.i)>=0;
    h+='<label class="fld" style="flex-direction:row;align-items:center;gap:5px;font-size:.82rem"><input type="checkbox" data-iso="'+cc.i+'" '+(on?'checked':'')+'> '+esc(cName(cc.i,currentLang()))+'</label>';
  });
  h+='</div></div>';
  h+=explain({what:['Pick one commodity and tick the countries to compare. Each line is rebased to 100 at its own first published month inside the window, so the shapes are comparable even when price levels are not.','اختر سلعة واحدة وحدد البلدان للمقارنة. كل خط يُعاد تأسيسه على 100 عند أول شهر منشور له داخل النافذة، فتصبح الأشكال قابلة للمقارنة حتى لو لم تكن المستويات كذلك.'],
    analogy:['Like a race where every runner starts at the same line, whatever their height.','مثل سباق يبدأ فيه كل عدّاء من الخط نفسه مهما كان طوله.'],
    source:['One series per country: the national average where the source publishes one, otherwise the longest market series. The table names which one was used.','سلسلة واحدة لكل بلد: المتوسط الوطني حيث ينشره المصدر، وإلا فأطول سلسلة سوقية. ويذكر الجدول أي سلسلة استُخدمت.'],
    why:['It answers whether your country is an outlier or simply part of a regional move, which changes what the right response is.','يجيب هل بلدك استثناء أم جزء من حركة إقليمية، وهذا يغيّر الاستجابة الصحيحة.']});
  var ser=[],rows=[];
  var from=addMonths(DATA.meta.latest_month,-71);
  c.isos.forEach(function(iso,i){
    var s=pickSeries(iso,c.cm); if(!s)return;
    var field=c.basis==='real'&&!hasReal(s)?'local':c.basis;
    var base=null,pts=[];
    s.p.forEach(function(r){
      if(r[0]<from)return;
      var v=r[F[field]]; if(v===null||v===undefined)return;
      if(base===null)base=v;
      pts.push({x:r[0],y:v/base*100,label:fmtMonthShort(r[0],currentLang())});
    });
    if(base)ser.push({name:cName(iso,currentLang()),points:pts,color:PAL[i%PAL.length]});
    var L1=lastObs(s,field), c12=null,c60=null;
    if(L1){var a=valAt(s,addMonths(L1.ym,-12),field);if(a!==null)c12=pct(a,L1.v);
           var b=valAt(s,addMonths(L1.ym,-60),field);if(b!==null)c60=pct(b,L1.v);}
    var u0=lastObs(s,'usd'); var ukg=(u0&&s.cv)?u0.v*s.cv:null;
    rows.push({iso:iso,s:s,field:field,c12:c12,c60:c60,ukg:ukg,L1:L1});
  });
  rows.sort(function(a,b){return (b.c12===null?-999:b.c12)-(a.c12===null?-999:a.c12);});
  h+='<div class="card"><h3><span>'+esc(cmName({cm:c.cm},currentLang()))+' — '+T('indexed price path','مسار السعر كمجموع نسبي')+'</span><span class="pill">'+T('last 72 months','آخر 72 شهرًا')+'</span></h3>';
  h+=svgLine({series:ser,height:320,width:900,xTicks:7,yDp:0});
  h+=legend(ser.map(function(x){return {name:x.name,color:x.color};}));
  h+=explain({what:['Each country\'s price path for the same product, set to 100 at the start of the window. The steepest line is the country where this product got dearest fastest.','مسار سعر كل بلد للسلعة نفسها، مضبوطًا على 100 عند بداية النافذة. أشد الخطوط انحدارًا هو البلد الذي غلا فيه المنتج أسرع.'],
    analogy:['Like comparing how much each city\'s taxi fare rose, starting from the same fare, rather than comparing the fares themselves.','مثل مقارنة مقدار ارتفاع أجرة التاكسي في كل مدينة من الأجرة نفسها، لا مقارنة الأجرة نفسها.'],
    source:['Real basis uses each country\'s own deflated series; three countries have none (Somalia, Syria, Yemen) and fall back to nominal, which is stated in the table.','الأساس الحقيقي يستخدم السلسلة المعدّلة لكل بلد؛ وثلاث دول لا تملكها (الصومال وسوريا واليمن) فتستخدم الاسمي، وهو مذكور في الجدول.'],
    why:['A country that is an outlier on the same product in the same months is a policy or currency story, not a world-market story.','البلد الشاذ في السلعة نفسها في الشهور نفسها يمثل قصة سياسة أو عملة لا قصة سوق عالمية.']});
  h+='</div>';
  h+='<div class="card" style="margin-top:14px"><h3>'+T('Same commodity, country by country','السلعة نفسها، بلدًا ببلد')+'</h3><div class="scroll"><table><thead><tr><th>'+T('Country','البلد')+'</th><th>'+T('Series used','السلسلة المستخدمة')+'</th><th class="num">'+T('Latest','الأحدث')+'</th><th class="num">'+T('12-month','12 شهرًا')+'</th><th class="num">'+T('5-year','5 سنوات')+'</th><th class="num">'+T('USD per kg','دولار/كغ')+'</th></tr></thead><tbody>';
  rows.forEach(function(r){
    h+='<tr><td>'+esc(cName(r.iso,currentLang()))+'</td><td class="tiny">'+esc(r.s.m)+' · '+(r.field==='real'?T('real','حقيقي'):T('nominal','اسمي'))+'</td><td class="num">'+(r.L1?num(r.L1.v)+' '+esc(r.s.cur):'—')+'</td><td class="num">'+chSpan(r.c12)+'</td><td class="num">'+chSpan(r.c60)+'</td><td class="num">'+(r.ukg===null?'—':num(r.ukg,3))+'</td></tr>';
  });
  h+='</tbody></table></div>';
  h+=explain({what:['The same comparison as numbers: latest price, 12-month and 5-year change, and the price per kilogram in dollars where the unit allows conversion.','المقارنة نفسها بالأرقام: آخر سعر، والتغيّر خلال 12 شهرًا و5 سنوات، والسعر للكيلوغرام بالدولار حيث تسمح الوحدة بالتحويل.'],
    analogy:['Like a price board at a market entrance: the same tomatoes, different stalls, one unit.','مثل لوحة أسعار عند مدخل سوق: الطماطم نفسها، بسطات مختلفة، ووحدة واحدة.'],
    source:['Each row is a published FPMA series. The dollar-per-kilogram column multiplies the dollar price by the unit factor, and is left empty where the source gives no factor (litres, single units, and Chad\'s "Coro" label).','كل صف سلسلة FPMA منشورة. وعمود دولار/كغ يضرب سعر الدولار في معامل الوحدة، ويُترك فارغًا حيث لا يعطي المصدر معاملًا (اللترات، والوحدات المفردة، ووحدة "كورو" في تشاد).'],
    why:['It is the only fair cross-country comparison, because local currencies and package sizes differ.','هي المقارنة الدولية العادلة الوحيدة، لأن العملات وأحجام العبوات تختلف.']});
  h+='</div>';
  el('screen-compare').innerHTML=h;
  el('c-cm').onchange=function(){STATE.cmp.cm=this.value;renderCompare();};
  el('c-basis').onchange=function(){STATE.cmp.basis=this.value;renderCompare();};
  Array.prototype.forEach.call(document.querySelectorAll('#c-countries input[type=checkbox]'),function(cb){
    cb.onchange=function(){
      var v=this.getAttribute('data-iso');
      var i=STATE.cmp.isos.indexOf(v);
      if(this.checked&&i<0)STATE.cmp.isos.push(v);
      if(!this.checked&&i>=0)STATE.cmp.isos.splice(i,1);
      if(!STATE.cmp.isos.length)STATE.cmp.isos=[v];
      renderCompare();
    };
  });
}

/* ---------- simulation screen ---------- */
function renderSim(){
  var cur=SIMS.filter(function(x){return x.id===STATE.sim.id;})[0]||SIMS[0];
  var p=STATE.sim.p;
  var h='<div class="toolbar" id="sim-tabs">';
  SIMS.forEach(function(s){
    h+='<button class="act '+(s.id===cur.id?'':'ghost')+'" data-sim="'+s.id+'">'+esc(L2(s.title))+'</button>';
  });
  h+='</div>';
  h+='<div class="card"><h3><span>'+esc(L2(cur.title))+'</span></h3><p class="small">'+esc(L2(cur.intro))+'</p>';
  h+='<div class="row" style="margin:10px 0 4px">';
  cur.controls.forEach(function(c){
    var v=(p[c.id]!==undefined)?p[c.id]:c.def;
    if(p[c.id]===undefined)p[c.id]=c.def;
    if(c.type==='country'){
      h+='<label class="fld">'+esc(L2(c.label))+'<select data-cid="'+c.id+'">'+countryOpts(v)+'</select></label>';
    } else if(c.type==='commodity'){
      var iso=p.iso||'EGY';
      if(!pickSeries(iso,v)){ var l=commoditiesOf(iso); if(l.length&&l.indexOf(v)<0){v=l[0];p[c.id]=v;} }
      h+='<label class="fld">'+esc(L2(c.label))+'<select data-cid="'+c.id+'">'+commodityOpts(iso,v)+'</select></label>';
    } else {
      h+='<label class="fld">'+esc(L2(c.label))+'<input type="number" data-cid="'+c.id+'" value="'+v+'" step="'+(c.type==='number'&&c.max>100?'1':'1')+'"></label>';
    }
  });
  h+='</div>';
  var out=null;
  try{ out=cur.run(p); }catch(e){ out=null; }
  if(!out){
    h+='<div class="note warn">'+T('This combination cannot be computed from published months: the series is too short or the two inputs are not both published in the same month. Pick another country or commodity.','هذا التركيب لا يمكن حسابه من الأشهر المنشورة: السلسلة قصيرة جدًا أو المُدخلان غير منشورين في الشهر نفسه. اختر بلدًا أو سلعة أخرى.')+'</div>';
  } else {
    h+='<div class="grid g4" style="margin:12px 0">';
    out.stats.forEach(function(st){ h+='<div class="kpi"><div class="l">'+esc(L2(st.label))+'</div><div class="v '+(st.tone||'')+'" style="font-size:1.1rem">'+isoNum(st.value)+'</div></div>'; });
    h+='</div>';
    var ch=out.chart;
    var ser=[{name:L2(ch.labelMeasured),points:ch.measured.map(function(x){return {x:x.ym,y:x.v,label:fmtMonthShort(x.ym,currentLang())};}),color:PAL[0]}];
    if(ch.projected&&ch.projected.length)ser.push({name:L2(ch.labelProjected),points:ch.projected.map(function(x){return {x:x.ym,y:x.v,label:fmtMonthShort(x.ym,currentLang())};}),color:PAL[1],dash:true});
    h+='<div class="card" style="margin-top:8px"><h3><span>'+T('Measured and projected','المقاس والمتوقع')+'</span><span class="pill">'+T('solid = measured, dashed = projected','متصل = مقاس، متقطع = متوقع')+'</span></h3>';
    h+=svgLine({series:ser,height:300,width:900,xTicks:7,yDp:2,ymBreak:ch.ymBreak,threshold:ch.threshold});
    h+=legend(ser.map(function(x){return {name:x.name,color:x.color};}));
    h+=explain({what:['The solid line is what the source actually published. The dashed line is this simulation\'s projection, computed from the inputs above, and the vertical line marks where measurement stops.','الخط المتصل ما نشره المصدر فعلًا. والخط المتقطع إسقاط هذه المحاكاة محسوبًا من المُدخلات أعلاه، والخط الرأسي يحدد أين ينتهي القياس.'],
      analogy:['Like a weather chart: the recorded temperatures on the left, the forecast on the right, and a clear line between them.','مثل خريطة طقس: الحرارات المسجلة على اليسار، والتوقع على اليمين، وخط واضح يفصل بينهما.'],
      source:['Measured points are published FPMA months. Projected points come only from the formula printed below, applied to the last measured value.','النقاط المقاسة أشهر FPMA منشورة. والنقاط المتوقعة تأتي فقط من المعادلة المطبوعة أدناه مطبقة على آخر قيمة مقاسة.'],
      why:['Keeping the two visually separate stops a projection from being read later as if it were data.','الفصل البصري بين الاثنين يمنع أن يُقرأ الإسقاط لاحقًا كأنه بيانات.']});
    h+='</div>';
    h+='<div class="card" style="margin-top:12px"><h3>'+T('Formula, with the numbers substituted','المعادلة، بالأرقام المعوّضة')+'</h3><div class="an"><div class="f" dir="ltr">'+esc(L2(out.formula))+'</div></div>';
    if(out.note)h+='<p class="small">'+esc(L2(out.note))+'</p>';
    h+=explain({what:['The exact arithmetic behind the chart, with real numbers in place of symbols, so you can redo it on a calculator.','الحساب الدقيق خلف المخطط، بأرقام حقيقية مكان الرموز، لتتمكن من إعادته على آلة حاسبة.'],
      analogy:['Like a recipe that lists the actual amounts, not "some flour and some water".','مثل وصفة تذكر المقادير الفعلية لا "بعض الدقيق وبعض الماء".'],
      source:['The numbers are the published values named in the formula; nothing is rounded before the final line.','الأرقام هي القيم المنشورة المذكورة في المعادلة؛ ولا شيء يُقرّب قبل السطر الأخير.'],
      why:['A formula with numbers is falsifiable: anyone can check it, which is the difference between analysis and assertion.','المعادلة بالأرقام قابلة للتكذيب: يستطيع أي شخص التحقق منها، وهذا الفرق بين التحليل والادعاء.']});
    h+='</div>';
    if(out.reverse){
      h+='<div class="card" style="margin-top:12px"><h3>'+T('Reverse calculation','الحساب العكسي')+'</h3><p class="small">'+esc(L2(out.reverse.label))+'</p><div class="an"><div class="conc">'+esc(L2(out.reverse.text))+'</div></div>';
      h+=explain({what:['Instead of asking what happens to the price, it asks what would have to happen to reach a price you name.','بدلًا من سؤال ماذا يحدث للسعر، يسأل ما الذي يجب أن يحدث للوصول إلى سعر تسميه.'],
        analogy:['Like working backwards from the destination on a map to find the required speed.','مثل العمل عكسيًا من الوجهة على الخريطة لمعرفة السرعة المطلوبة.'],
        source:['The same formula rearranged, with the target you typed in place of the output.','المعادلة نفسها معاد ترتيبها، بالهدف الذي كتبته مكان الناتج.'],
        why:['It turns the model into a decision tool: what margin, what shock, what price is needed.','يحوّل النموذج إلى أداة قرار: أي هامش أو صدمة أو سعر مطلوب.']});
      h+='</div>';
    }
  }
  h+='</div>';
  el('screen-sim').innerHTML=h;
  Array.prototype.forEach.call(document.querySelectorAll('#sim-tabs button'),function(b){
    b.onclick=function(){STATE.sim.id=this.getAttribute('data-sim');STATE.sim.p={};renderSim();};
  });
  Array.prototype.forEach.call(document.querySelectorAll('#screen-sim [data-cid]'),function(inp){
    inp.onchange=function(){
      var id=this.getAttribute('data-cid');
      var val=(this.tagName==='SELECT')?this.value:(parseFloat(this.value)||0);
      STATE.sim.p[id]=val;
      if(id==='iso'){ var l=commoditiesOf(val); if(l.length){ STATE.sim.p.cm=l[0]; } }
      renderSim();
    };
  });
}

/* ---------- analyses screen ---------- */
function analysisCard(a){
  var basis=a.field==='real'?T('real','حقيقي'):(a.field==='usd'?T('US dollars','دولار'):T('nominal','اسمي'));
  var h='<div class="an" data-n="'+a.n+'" data-sec="'+a.sec+'" data-iso="'+(a.iso||'')+'">';
  h+='<header><span class="n">'+a.n+'</span><span class="t">'+esc(L2(a.title))+'</span></header>';
  h+='<div class="meta">'+esc(L2(a.indicator))+' · '+T('year','السنة')+': '+esc(a.year)+' · '+T('basis','الأساس')+': '+basis+'</div>';
  h+='<div class="fig">'+isoNum(esc(L2(a.value)))+'</div>';
  h+='<div class="lab">'+T('Formula, with the numbers substituted','المعادلة، بالأرقام المعوّضة')+'</div><div class="f" dir="ltr">'+esc(L2(a.formula))+'</div>';
  h+='<div class="lab">'+T('Assumption','الافتراض')+'</div><div class="asmp">'+esc(L2(a.assumption))+'</div>';
  h+='<div class="lab" style="margin-top:8px">'+T('Conclusion','الخلاصة')+'</div><div class="conc">'+esc(L2(a.conclusion))+'</div>';
  if(a.chart&&a.chart.length>3){
    var vals=a.chart.map(function(x){return x.v;}).filter(function(v){return v!==null;});
    if(vals.length>3)h+='<div style="margin-top:8px">'+sparkline(vals,a.figure>=0?'#a8321f':'#1f6b4a')+'</div>';
  }
  h+=explain({what:['One numbered finding: the figure it computes, the arithmetic that produces it, the assumption it rests on, and what the number implies.','نتيجة مرقمة واحدة: الرقم الذي تحسبه، والحساب الذي ينتجه، والافتراض الذي تقوم عليه، وما يعنيه الرقم.'],
    analogy:['Like a line in an audit: the number, the working, the caveat, and the judgement.','مثل سطر في تقرير مراجعة: الرقم، والحساب، والتحفظ، والحكم.'],
    source:['Computed at page load from the embedded snapshot of FAO GIEWS FPMA data ('+(a.s?esc(a.s.src):'multiple series')+').','يُحسب عند فتح الصفحة من اللقطة المدمجة لبيانات FAO GIEWS FPMA ('+(a.s?esc(a.s.src):'عدة سلاسل')+').'],
    why:['Every line can be checked against the raw source, which is the standard this project holds itself to.','كل سطر يمكن التحقق منه مقابل المصدر الخام، وهو المعيار الذي يلتزم به هذا المشروع.']});
  return h+'</div>';
}
function renderAnalyses(){
  var f=STATE.an;
  var list=ANALYSES.filter(function(a){
    if(f.sec!=='all'&&a.sec!==f.sec)return false;
    if(f.iso!=='all'&&a.iso!==f.iso)return false;
    if(f.q){ var q=f.q.toLowerCase();
      var hay=(a.title.en+' '+a.title.ar+' '+a.cm+' '+(a.iso||'')+' '+(a.indicator.en||'')).toLowerCase();
      if(hay.indexOf(q)<0)return false; }
    return true;
  });
  var h='<div class="toolbar">'
   +'<label class="fld">'+T('Section','القسم')+'<select id="a-sec">'+opt('all',T('All sections','كل الأقسام'),f.sec)
     +SECTIONS.map(function(s){return opt(s.id,s.n+'. '+L2(s.t),f.sec);}).join('')+'</select></label>'
   +'<label class="fld">'+T('Country','البلد')+'<select id="a-iso">'+opt('all',T('All countries','كل البلدان'),f.iso)
     +countriesSorted().map(function(c){return opt(c.i,cName(c.i,currentLang()),f.iso);}).join('')+'</select></label>'
   +'<label class="fld">'+T('Search','بحث')+'<input type="text" id="a-q" value="'+esc(f.q)+'" placeholder="'+T('commodity, country, word','سلعة أو بلد أو كلمة')+'"></label>'
   +'<span class="pill" style="margin-inline-start:auto">'+list.length+' / '+ANALYSES.length+' '+T('analyses','تحليل')+'</span>'
   +'</div>';
  h+=explain({what:['Every numbered analysis in the project, filtered by section, country or a word. The number is stable and is the same one used in the verification log.','كل تحليل مرقم في المشروع، مع تصفية بالقسم أو البلد أو كلمة. والرقم ثابت وهو نفسه المستخدم في سجل التحقق.'],
    analogy:['Like an index at the back of a report: you go straight to the finding you need.','مثل فهرس في آخر تقرير: تذهب مباشرة إلى النتيجة التي تحتاجها.'],
    source:['Generated from the embedded snapshot when the page loads; nothing is pre-written text.','تُولَّد من اللقطة المدمجة عند فتح الصفحة؛ ولا شيء منها نص مكتوب مسبقًا.'],
    why:['Filtering by country is how you answer "what do I need to know about Egypt" in one screen.','التصفية بالبلد هي طريقة الإجابة عن "ماذا أحتاج أن أعرف عن مصر" في شاشة واحدة.']});
  var lastSec=null;
  list.forEach(function(a){
    if(a.sec!==lastSec){
      lastSec=a.sec;
      var sec=SEC_BY[a.sec];
      if(sec){
        h+='<div class="secthead"><h2>'+sec.n+'. '+esc(L2(sec.t))+'</h2><p>'+esc(L2(sec.intro))+'</p></div>';
      }
    }
    h+=analysisCard(a);
  });
  if(!list.length)h+='<div class="note">'+T('No analysis matches this filter.','لا يوجد تحليل مطابق لهذه التصفية.')+'</div>';
  el('screen-analyses').innerHTML=h;
  el('a-sec').onchange=function(){STATE.an.sec=this.value;renderAnalyses();};
  el('a-iso').onchange=function(){STATE.an.iso=this.value;renderAnalyses();};
  el('a-q').oninput=function(){STATE.an.q=this.value;renderAnalyses();};
}

/* ---------- sources and method ---------- */
function renderSources(){
  var h='';
  h+='<div class="card"><h3><span>'+T('Exact licence and commercial-use restriction','الترخيص الدقيق وقيود الاستخدام التجاري')+'</span></h3>';
  h+='<p><b>'+T('Licence of the data','ترخيص البيانات')+':</b> '+esc(DATA.meta.licence_en)+'</p>';
  h+='<p class="small">'+T('This is the licence FAO attaches to this dataset in its own open-data catalogue entry for "Domestic Retail Prices" (FAO catalog, data.apps.fao.org), last updated there on 14 July 2026. It is a Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International licence: attribution required, commercial use not permitted, derivative works must carry the same licence.','هذا هو الترخيص الذي تربطه المنظمة بمجموعة البيانات هذه في مدخلها الخاص في كتالوج البيانات المفتوحة لعنوان "أسعار التجزئة المحلية" (كتالوج المنظمة، data.apps.fao.org)، وآخر تحديث هناك 14 يوليو 2026. وهو ترخيص مشاع إبداعي "نسب المصنف - غير تجاري - الترخيص بالمثل 4.0 دولي": نسبة المصنف مطلوبة، والاستخدام التجاري غير مسموح، والأعمال المشتقة تحمل الترخيص نفسه.')+'</p>';
  h+='<div class="note warn"><b>'+T('Commercial use is restricted.','الاستخدام التجاري مقيّد.')+'</b> '+T('The NonCommercial condition means this data may not be used "for or in conjunction with the promotion of a commercial enterprise and/or its products or services". FAO\'s Statistical Database Terms of Use add that datasets shall not be used in any way that suggests FAO endorses a company, product or service, and that requests for resale or other commercial rights go to copyright@fao.org through the FAO licence request form.','شرط "غير تجاري" يعني أن هذه البيانات لا يجوز استخدامها "لأجل أو بالاقتران مع الترويج لمؤسسة تجارية و/أو منتجاتها أو خدماتها". وتضيف شروط استخدام قواعد البيانات الإحصائية للمنظمة أن البيانات لا تُستخدم بأي طريقة توحي بأن المنظمة تؤيد شركة أو منتجًا أو خدمة، وأن طلبات إعادة البيع أو الحقوق التجارية الأخرى تُرسل إلى copyright@fao.org عبر نموذج طلب الترخيص.')+'</div>';
  h+='<p class="small">'+T('Third-party components: many domestic series are contributed to FAO by national statistics offices, WFP\'s VAM unit, FEWS NET and others. The source field is carried on every series in this app and shown on the series screen. FAO states that it does not necessarily own each component and that reuse of a third-party component may need that owner\'s permission.','مكوّنات طرف ثالث: كثير من السلاسل المحلية تساهم بها في المنظمة أجهزة إحصاء وطنية ووحدة التحليل والرصد للأمن الغذائي ببرنامج الأغذية العالمي وشبكة FEWS NET وغيرها. حقل المصدر محفوظ لكل سلسلة في هذا التطبيق ومعروض في شاشة السلاسل. وتذكر المنظمة أنها لا تملك بالضرورة كل مكوّن وأن إعادة استخدام مكوّن طرف ثالث قد تحتاج إذن مالكه.')+'</p>';
  h+=explain({what:['The exact terms under which this data may be used, including the non-commercial restriction and the third-party caveat.','الشروط الدقيقة لاستخدام هذه البيانات، بما فيها قيد عدم الاستخدام التجاري وتحفظ الأطراف الثالثة.'],
    analogy:['Like the terms printed on a library card: you may read and quote, but not sell copies.','مثل الشروط المطبوعة على بطاقة مكتبة: لك أن تقرأ وتقتبس، لا أن تبيع نسخًا.'],
    source:['FAO catalog metadata for the dataset, FAO Statistical Database Terms of Use, and FAO\'s general Terms and Conditions for reuse of web content.','بيانات كتالوج المنظمة لمجموعة البيانات، وشروط استخدام قواعد البيانات الإحصائية، والشروط العامة لإعادة استخدام محتوى الموقع.'],
    why:['Attribution and the non-commercial limit travel with every figure in this app; using it in a paid product would breach the licence.','النسبة وحدّ عدم الاستخدام التجاري يرافقان كل رقم في هذا التطبيق؛ واستخدامه في منتج مدفوع يخالف الترخيص.']});
  h+='</div>';

  h+='<div class="card" style="margin-top:14px"><h3>'+T('The exact access path used, with date and version','مسار الوصول المستخدم بالضبط، بالتاريخ والإصدار')+'</h3>';
  h+='<table><tbody>'
   +'<tr><th>'+T('Source page (as given)','صفحة المصدر (كما وردت)')+'</th><td class="mono" dir="ltr"><a href="'+esc(DATA.meta.source_page)+'">'+esc(DATA.meta.source_page)+'</a></td></tr>'
   +'<tr><th>'+T('Where it redirects','إلى أين تُحوّل')+'</th><td class="mono" dir="ltr"><a href="'+esc(DATA.meta.source_landing)+'">'+esc(DATA.meta.source_landing)+'</a> — FPMA Tool V4</td></tr>'
   +'<tr><th>'+T('Series list (domestic)','قائمة السلاسل المحلية')+'</th><td class="mono" dir="ltr">'+esc(DATA.meta.api_series)+'</td></tr>'
   +'<tr><th>'+T('Series list (international)','قائمة السلاسل الدولية')+'</th><td class="mono" dir="ltr">'+esc(DATA.meta.api_series_intl)+'</td></tr>'
   +'<tr><th>'+T('Prices per series','الأسعار لكل سلسلة')+'</th><td class="mono" dir="ltr">'+esc(DATA.meta.api_prices)+'</td></tr>'
   +'<tr><th>'+T('Retrieved','تاريخ السحب')+'</th><td>'+esc(DATA.meta.retrieved)+' — '+esc(T(DATA.meta.retrieved_note_en,DATA.meta.retrieved_note_ar))+'</td></tr>'
   +'<tr><th>'+T('Series in the source','عدد السلاسل في المصدر')+'</th><td>'+num(DATA.meta.series_domestic_api,0)+' '+T('domestic +','محلية +')+' '+num(DATA.meta.series_international_api,0)+' '+T('international','دولية')+'</td></tr>'
   +'<tr><th>'+T('Series in this snapshot','السلاسل في هذه اللقطة')+'</th><td>'+num(DATA.meta.series_in_snapshot,0)+' · '+num(DATA.meta.points,0)+' '+T('monthly points','نقطة شهرية')+'</td></tr>'
   +'<tr><th>'+T('Selection rule','قاعدة الاختيار')+'</th><td>'+T('All 1,127 domestic series for 23 countries in scope (Egypt first, then Saudi Arabia, Jordan, Türkiye, South Africa and the neighbours where the source covers them), plus all 90 international benchmark series for comparison.','جميع السلاسل المحلية وعددها 1127 لـ23 بلدًا في النطاق (مصر أولًا، ثم السعودية والأردن وتركيا وجنوب أفريقيا والجيران حيث يغطيهم المصدر)، مع جميع السلاسل الدولية الـ90 للمقارنة.')+'</td></tr>'
   +'</tbody></table>';
  h+=explain({what:['The exact endpoint, the exact date and the exact selection rule, so the snapshot can be rebuilt and checked.','الواجهة الدقيقة والتاريخ الدقيق وقاعدة الاختيار الدقيقة، حتى يمكن إعادة بناء اللقطة والتحقق منها.'],
    analogy:['Like the citation at the bottom of a chart in a printed report: where it came from, when, and which pages.','مثل الإسناد أسفل مخطط في تقرير مطبوع: من أين جاء، ومتى، وأي صفحات.'],
    source:['The endpoint structure of the FPMA tool\'s own API (the tool itself is a single-page app; the JSON endpoints are what its interface calls). No third-party mirror or alternative publisher was used.','بنية واجهة أداة FPMA نفسها (الأداة تطبيق صفحة واحدة، ونقاط JSON هي ما تستدعيه واجهتها). لم يُستخدم أي ناسخ أو ناشر بديل.'],
    why:['Without this, a figure cannot be reproduced, and an unreproducible figure is an opinion.','بدون هذا لا يمكن إعادة إنتاج أي رقم، والرقم غير القابل لإعادة الإنتاج رأي.']});
  h+='</div>';

  /* method */
  h+='<div class="card" style="margin-top:14px"><h3>'+T('Method: every rule this app applies','المنهجية: كل قاعدة يطبقها التطبيق')+'</h3><ul class="small">';
  var rules=[
   [['Nominal price','السعر الاسمي'],['The local-currency price exactly as published by FAO for that market, commodity and month.','السعر بالعملة المحلية كما تنشره المنظمة لذلك السوق والسلعة والشهر.']],
   [['Real price','السعر الحقيقي'],['FAO\'s own price_value_real: the local price deflated with the CPI series FAO attaches to that country. This app does not deflate anything itself, so its real prices are the source\'s, not a reconstruction.','قيمة price_value_real من المنظمة: السعر المحلي معدّلًا بسلسلة أسعار المستهلك التي تربطها المنظمة بالبلد. لا يعدّل التطبيق شيئًا بنفسه، فأسعاره الحقيقية هي أسعار المصدر لا إعادة بناء.']],
   [['US dollar price','سعر الدولار'],['FAO\'s own price_value_dollar, converted at the exchange rate the source uses for that month. No parallel-market rate is applied.','قيمة price_value_dollar من المنظمة، محوّلة بسعر الصرف الذي يستخدمه المصدر لذلك الشهر. لا يُطبق سعر السوق الموازية.']],
   [['Gaps','الفجوات'],['A month with no published value is a gap. Nothing is interpolated, carried forward or estimated anywhere in this app, and each analysis that cannot be computed because of a gap says so instead of producing a number.','الشهر بلا قيمة منشورة فجوة. لا شيء يُستكمل أو يُدوَّر أو يُقدَّر في أي موضع، وكل تحليل يتعذر حسابه بسبب فجوة يذكر ذلك بدل إنتاج رقم.']],
   [['Published zero','الصفر المنشور'],['A price of exactly zero between two positive prices is treated as a missing value, because a zero cannot be a market price. One case was found and is documented in the analyses.','السعر الصفري تمامًا بين سعرين موجبين يُعامَل قيمة غائبة، لأن الصفر لا يكون سعر سوق. وُجدت حالة واحدة وهي موثقة في التحليلات.']],
   [['Unit normalisation','توحيد الوحدة'],['For comparisons per kilogram the price is multiplied by the source\'s conversion factor. Where the factor contradicts the unit label (a 900 g package carrying 0.9), the factor is recomputed from the label and the change is logged. Units that cannot be converted (litres, single units, Chad\'s "Coro") are excluded from per-kilogram comparisons rather than assumed.','في المقارنات لكل كيلوغرام يُضرب السعر في معامل التحويل الذي يعطيه المصدر. وحيث يخالف المعامل وحدة القياس (عبوة 900 غرام بمعامل 0.9) يُعاد حساب المعامل من الوحدة ويُسجل التغيير. والوحدات غير القابلة للتحويل (اللترات، والوحدات المفردة، ووحدة "كورو" في تشاد) تُستبعد من مقارنات الكيلوغرام بدل افتراضها.']],
   [['Seasonal anomaly','الشذوذ الموسمي'],['Latest price divided by the mean of the same calendar month in the five previous years, minus one. At least three of the five years must be published or the anomaly is not computed.','آخر سعر مقسومًا على متوسط الشهر الميلادي نفسه في الأعوام الخمسة السابقة ناقص واحد. ويجب نشر ثلاث سنوات على الأقل من الخمس وإلا لا يُحسب الشذوذ.']],
   [['Early-warning levels','مستويات الإنذار'],['This project\'s own rule: medium alert at +15% or more, high alert at +30% or more above the seasonal norm. It is not an official FAO alert; FAO publishes its own in GIEWS Country Briefs.','قاعدة هذا المشروع: إنذار متوسط عند +15% أو أكثر، ومرتفع عند +30% أو أكثر فوق المعدل الموسمي. وليست إنذارًا رسميًا للمنظمة، فالمنظمة تنشر إنذاراتها في تقارير GIEWS القطرية.']],
   [['Dollar prices in multi-rate countries','أسعار الدولار في البلدان متعددة الأسعار'],['The dollar column is the source\'s conversion at the rate FAO applied that month. Where a country runs an official and a parallel rate the two can differ by an order of magnitude (Lebanon\'s series are converted at 1,507.5 pounds to the dollar while the local price rose 3,746%). Dollar figures for those countries are therefore at the source\'s rate, not the market rate, and no dollar ranking here should be read as a purchasing-power ranking.','عمود الدولار هو تحويل المصدر بسعر الصرف الذي طبقته المنظمة ذلك الشهر. وحيث يوجد سعر رسمي وسعر موازٍ قد يفترقان بمرتبة عشرية (سلاسل لبنان تُحوَّل على 1507.5 ليرة للدولار بينما ارتفع السعر المحلي 3746%). فأرقام الدولار لهذه البلدان بسعر المصدر لا سعر السوق، ولا ينبغي قراءة أي ترتيب دولاري هنا كترتيب قدرة شرائية.']],
   [['Aggregation','التجميع'],['Prices are never summed across countries, and a series is never treated as a country total. Each figure belongs to one published series; cross-country figures are medians, ranks or ratios of series, and say so.','لا تُجمع الأسعار عبر البلدان أبدًا، ولا تُعامَل سلسلة كإجمالي بلد. كل رقم يخص سلسلة منشورة واحدة؛ والأرقام العابرة للبلدان متوسطات أو مراتب أو نسب بين سلاسل، وهي تذكر ذلك.']],
   [['Years','الأعوام'],['Every analysis names the month and year its figures come from, in the card header and in its formula.','كل تحليل يذكر الشهر والسنة التي جاءت منها أرقامه، في ترويسة البطاقة وفي معادلته.']]
  ];
  rules.forEach(function(r){ h+='<li><b>'+esc(L2({en:r[0][0],ar:r[0][1]}))+'</b>: '+esc(L2({en:r[1][0],ar:r[1][1]}))+'</li>'; });
  h+='</ul>';
  h+=explain({what:['The ten rules that decide every number in the app, stated so that a reader can disagree with a rule rather than guess at it.','القواعد العشر التي تحدد كل رقم في التطبيق، معلنة ليستطيع القارئ الاعتراض على قاعدة بدل التخمين.'],
    analogy:['Like the rules card in a board game: they do not make the game interesting, but without them the result means nothing.','مثل بطاقة القواعد في لعبة: لا تجعل اللعبة ممتعة، لكن بدونها لا معنى للنتيجة.'],
    source:['FAO GIEWS FPMA field definitions for the price columns, plus this project\'s own documented choices for gaps, unit factors and alerts.','تعريفات حقول الأسعار في FPMA، مع خيارات هذا المشروع الموثقة للفجوات ومعاملات الوحدات والإنذارات.'],
    why:['A rule you can see is a rule you can audit; this is the part of the app that keeps the rest honest.','القاعدة المرئية قاعدة قابلة للتدقيق؛ وهذا هو الجزء الذي يحفظ أمانة بقية التطبيق.']});
  h+='</div>';

  /* coverage */
  var cov=[];
  countriesSorted().forEach(function(c){
    if(c.i==='IPS')return;
    var ss=BY_C[c.i]||[]; if(!ss.length)return;
    var first=999999,last=0,pts=0,real=0,markets={};
    ss.forEach(function(s){
      markets[s.m]=1;
      if(s.p[0][0]<first)first=s.p[0][0];
      if(s.p[s.p.length-1][0]>last)last=s.p[s.p.length-1][0];
      s.p.forEach(function(r){pts++;if(r[2]!==null&&r[2]!==undefined)real++;});
    });
    cov.push({c:c,n:ss.length,mk:Object.keys(markets).length,first:first,last:last,pts:pts,real:real});
  });
  h+='<div class="card" style="margin-top:14px"><h3><span>'+T('Coverage by country','التغطية حسب البلد')+'</span><span class="pill">'+T('built from datapoints, not from metadata','مبنية من النقاط لا من البيانات الوصفية')+'</span></h3>';
  h+='<div class="scroll"><table><thead><tr><th>'+T('Country','البلد')+'</th><th class="num">'+T('Series','سلاسل')+'</th><th class="num">'+T('Markets','أسواق')+'</th><th>'+T('First month','أول شهر')+'</th><th>'+T('Last month','آخر شهر')+'</th><th class="num">'+T('Monthly points','نقاط شهرية')+'</th><th class="num">'+T('With real price','بسعر حقيقي')+'</th></tr></thead><tbody>';
  cov.forEach(function(r){
    h+='<tr><td>'+esc(cName(r.c.i,currentLang()))+'</td><td class="num">'+r.n+'</td><td class="num">'+r.mk+'</td><td>'+fmtMonth(r.first,currentLang())+'</td><td>'+fmtMonth(r.last,currentLang())+'</td><td class="num">'+num(r.pts,0)+'</td><td class="num">'+num(r.real,0)+'</td></tr>';
  });
  h+='</tbody></table></div>';
  h+=explain({what:['What the source actually publishes for each country: how many series, over how many markets, from which month to which month, and how many of those points carry a deflated price.','ما ينشره المصدر فعليًا لكل بلد: كم سلسلة، وكم سوقًا، ومن أي شهر إلى أي شهر، وكم نقطة منها تحمل سعرًا معدّلًا.'],
    analogy:['Like the label on a bag of rice: net weight, and how much of it is actually rice.','مثل البطاقة على كيس أرز: الوزن الصافي، وكم منه أرز فعلًا.'],
    source:['Counted from the datapoints returned by the price endpoint, so a metadata date that disagrees with the data does not distort it.','محسوبة من النقاط التي تعيدها واجهة الأسعار، فلا يشوّها تاريخ وصفي يخالف البيانات.'],
    why:['It shows at a glance where a conclusion is well supported and where it rests on a handful of points.','تُظهر بنظرة أين تستند النتيجة إلى دعم قوي وأين تقوم على نقاط قليلة.']});
  h+='</div>';

  /* quality log */
  h+='<div class="card" style="margin-top:14px"><h3>'+T('Data-quality log: what was found in the source','سجل جودة البيانات: ما وُجد في المصدر')+'</h3>';
  var checks=DATA.quality.checks;
  h+='<table><thead><tr><th>'+T('Check','الفحص')+'</th><th class="num">'+T('Count','العدد')+'</th><th>'+T('What was done','ما تم')+'</th></tr></thead><tbody>';
  var act=[T('Treated as a gap','عُومل كفجوة'),T('Factor recomputed from the unit label','أُعيد حساب المعامل من وحدة القياس'),T('Datapoints followed; disagreement recorded','اتُّبعت النقاط وسُجل الاختلاف'),T('Kept, flagged in the method','أُبقيت مع التنبيه في المنهجية'),T('Nominal and USD basis used, stated on each card','استُخدم الأساس الاسمي والدولار مع ذكره على كل بطاقة'),T('Excluded from per-kilogram comparisons','استُبعدت من مقارنات الكيلوغرام')];
  var names=[
    ['Published zero between two positive values','صفر منشور بين قيمتين موجبتين'],
    ['Unit conversion factor inconsistent with the unit label','معامل تحويل لا يتوافق مع وحدة القياس'],
    ['Series metadata dates disagree with datapoints','تواريخ وصفية تخالف النقاط'],
    ['Constant value runs of 18+ months','تتابع قيم ثابتة 18 شهرًا أو أكثر'],
    ['No deflated (real) prices in this source','لا أسعار معدّلة في هذه السلاسل'],
    ['Unit label that cannot be converted to kg','وحدة لا تُحوّل إلى كيلوغرام']
  ];
  checks.forEach(function(c,i){
    h+='<tr><td>'+esc(L2({en:names[i][0],ar:names[i][1]}))+'</td><td class="num">'+(c.count===null?'—':num(c.count,0))+'</td><td class="small">'+esc(act[i]||'')+'</td></tr>';
  });
  h+='</tbody></table>';
  h+='<p class="tiny" style="margin-top:8px">'+T('Full detail, including every affected series identifier, is in the data-quality section of the numbered analyses and in LOG.md shipped with this app.','التفصيل الكامل، بما فيه معرّف كل سلسلة متأثرة، في قسم جودة البيانات داخل التحليلات المرقمة وفي ملف LOG.md المرفق مع التطبيق.')+'</p>';
  h+=explain({what:['Six checks run over the whole snapshot before anything is computed, with the count of hits and what the app does about each.','ستة فحوص تُجرى على اللقطة كاملة قبل أي حساب، بعدد ما وُجد وما يفعله التطبيق في كل حالة.'],
    analogy:['Like a pre-flight checklist: it does not fly the plane, it stops the flight that should not happen.','مثل قائمة فحص قبل الطيران: لا تُطيّر الطائرة، لكنها تمنع الرحلة التي لا يجب أن تحدث.'],
    source:['Run by the build script over all 166,538 price points and 1,217 series; the same counts appear in LOG.md.','تُنفَّذ بواسطة سكربت البناء على 166,538 نقطة سعرية و1,217 سلسلة؛ والأعداد نفسها في LOG.md.'],
    why:['Two of these checks changed a figure. Without them the Lebanese per-kilogram prices would have been 19% too low and one Indian rice series would have shown a -100% change.','فحصان من هذه الفحوص غيّرا رقمًا. بدونهما كانت أسعار الكيلوغرام اللبنانية أدنى بـ19% وكانت سلسلة أرز هندية ستُظهر تغيّرًا -100%.']});
  h+='</div>';

  /* limits */
  h+='<div class="card" style="margin-top:14px"><h3>'+T('What this project does not do, and what the source does not cover','ما لا يفعله هذا المشروع، وما لا يغطيه المصدر')+'</h3><ul class="small">'
   +'<li>'+T('Morocco is not in the source. The FPMA domestic database carries no Moroccan series at all, so the country named in the brief cannot be analysed from this dataset, and no substitute publisher was used.','المغرب ليس في المصدر. لا تحمل قاعدة بيانات FPMA المحلية أي سلسلة مغربية، فالبلد المذكور في التكليف لا يمكن تحليله من هذه المجموعة، ولم يُستخدم ناشر بديل.')+'</li>'
   +'<li>'+T('No value is interpolated, back-filled or estimated anywhere, and no series is summed across countries.','لا تُستكمل أي قيمة ولا تُقدَّر في أي موضع، ولا تُجمع أي سلسلة عبر البلدان.')+'</li>'
   +'<li>'+T('The early-warning levels are this project\'s rule, not FAO\'s. FAO\'s own alerts live in GIEWS Country Briefs.','مستويات الإنذار المبكر قاعدة هذا المشروع لا قاعدة المنظمة. وإنذارات المنظمة في تقارير GIEWS القطرية.')+'</li>'
   +'<li>'+T('Quantities, consumption and import volumes are not in this dataset, so no import bill or calorie figure is derived here.','الكميات والاستهلاك وأحجام الاستيراد ليست في هذه المجموعة، فلا تُشتق هنا أي فاتورة استيراد أو رقم سعرات.')+'</li>'
   +'<li>'+T('Prices are market prices. They do not by themselves show what households actually paid, because subsidised or rationed purchases are not recorded.','الأسعار أسعار سوق. وهي لا تُظهر بذاتها ما دفعته الأسر فعلًا، لأن المشتريات المدعومة أو المقنّنة غير مسجلة.')+'</li>'
   +'</ul>';
  h+=explain({what:['The honest boundary of the project: what the data cannot support, and what was deliberately not done.','الحد الأمين للمشروع: ما لا تدعمه البيانات، وما لم يُفعل عن قصد.'],
    analogy:['Like a map that marks the roads that are not built rather than drawing them in.','مثل خريطة تحدد الطرق غير المنجزة بدل رسمها.'],
    source:['Checked against the source\'s own coverage list and field set.','مُتحقق منها مقابل قائمة تغطية المصدر وحقول بياناته.'],
    why:['Knowing the edge of the data is what stops a confident answer to a question the data never asked.','معرفة حدود البيانات هي ما يمنع إجابة واثقة عن سؤال لم تطرحه البيانات.']});
  h+='</div>';
  el('screen-sources').innerHTML=h;
}

/* ---------- boot ---------- */
var SCREENS=['overview','series','compare','sim','analyses','sources'];
function applyLang(){
  document.documentElement.lang=STATE.lang;
  document.documentElement.dir=STATE.lang==='ar'?'rtl':'ltr';
  document.body.dir=STATE.lang==='ar'?'rtl':'ltr';
  var b=document.querySelectorAll('.langbar button');
  Array.prototype.forEach.call(b,function(x){x.setAttribute('aria-pressed',x.getAttribute('data-lang')===STATE.lang?'true':'false');});
  Array.prototype.forEach.call(document.querySelectorAll('nav.tabs button'),function(x){
    x.textContent=T(NAVLBL[x.getAttribute('data-tab')][0],NAVLBL[x.getAttribute('data-tab')][1]);
  });
  el('brand-sub').textContent=T('FAO GIEWS food price and early-warning data','أسعار الغذاء والإنذار المبكر — FAO GIEWS');
}
var NAVLBL={overview:['Overview','نظرة عامة'],series:['Series','السلاسل'],compare:['Comparison','المقارنة'],sim:['Simulation','المحاكاة'],analyses:['Numbered analyses','التحليلات المرقمة'],sources:['Sources and method','المصادر والمنهجية']};
function show(tab){
  STATE.tab=tab;
  SCREENS.forEach(function(s){el('screen-'+s).classList.toggle('active',s===tab);});
  Array.prototype.forEach.call(document.querySelectorAll('nav.tabs button'),function(x){x.setAttribute('aria-selected',x.getAttribute('data-tab')===tab?'true':'false');});
  if(tab==='overview')renderOverview();
  if(tab==='series')renderSeries();
  if(tab==='compare')renderCompare();
  if(tab==='sim')renderSim();
  if(tab==='analyses')renderAnalyses();
  if(tab==='sources')renderSources();
}
function rerender(){show(STATE.tab);}
function boot(){
  buildAnalyses();
  try{ var saved=localStorage.getItem('giews.lang'); if(saved==='ar'||saved==='en')STATE.lang=saved; }catch(e){}
  applyLang();
  Array.prototype.forEach.call(document.querySelectorAll('.langbar button'),function(b){
    b.onclick=function(){ STATE.lang=this.getAttribute('data-lang'); try{localStorage.setItem('giews.lang',STATE.lang);}catch(e){} applyLang(); rerender(); };
  });
  Array.prototype.forEach.call(document.querySelectorAll('nav.tabs button'),function(b){
    b.onclick=function(){ show(this.getAttribute('data-tab')); };
  });
  el('set-lang').onchange=function(){ STATE.lang=this.value; try{localStorage.setItem('giews.lang',STATE.lang);}catch(e){} applyLang(); rerender(); };
  el('set-lang').value=STATE.lang;
  show('overview');
  window.__APP__={STATE:STATE,ANALYSES:ANALYSES,SIMS:SIMS,show:show,rerender:rerender,countAnalyses:function(){return ANALYSES.length;}};
  document.documentElement.setAttribute('data-ready','1');
}
