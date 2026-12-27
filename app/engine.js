/* GIEWS food price project - data engine. No libraries. */
'use strict';
var DATA = window.__SNAP__;
var MONTHS_EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var MONTHS_AR=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

function ymY(ym){return Math.floor(ym/100);}
function ymM(ym){return ym%100;}
function addMonths(ym,k){var y=ymY(ym),m=ymM(ym)+k;while(m>12){m-=12;y++;}while(m<1){m+=12;y--;}return y*100+m;}
function fmtMonth(ym,lang){if(!ym)return '';var m=ymM(ym);return (lang==='ar'?MONTHS_AR[m-1]:MONTHS_EN[m-1])+' '+ymY(ym);}
function fmtMonthShort(ym,lang){if(!ym)return '';var m=ymM(ym);return (lang==='ar'?MONTHS_AR[m-1]:MONTHS_EN[m-1])+" '"+String(ymY(ym)).slice(2);}
function num(v,dp){if(v===null||v===undefined||!isFinite(v))return '—';
  var d=(dp===undefined?2:dp);var s=Math.abs(v).toFixed(d);
  var p=s.split('.');p[0]=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,',');
  return (v<0?'-':'')+p.join('.');}
function pctTxt(v,dp){var d=(dp===undefined?1:dp);return (v>0?'+':'')+num(v,d)+'%';}
function pct(from,to){return (from===null||to===null||from===0||from===undefined)?null:(to/from-1)*100;}
function mean(a){var s=0,n=0;for(var i=0;i<a.length;i++){if(a[i]!==null&&isFinite(a[i])){s+=a[i];n++;}}return n?s/n:null;}
function sd(a){var m=mean(a);if(m===null)return null;var s=0,n=0;for(var i=0;i<a.length;i++){if(a[i]!==null&&isFinite(a[i])){s+=(a[i]-m)*(a[i]-m);n++;}}return n>1?Math.sqrt(s/(n-1)):null;}
function med(a){var b=a.filter(function(x){return x!==null&&isFinite(x);}).sort(function(x,y){return x-y;});
  if(!b.length)return null;var h=Math.floor(b.length/2);return b.length%2?b[h]:(b[h-1]+b[h])/2;}
function corr(x,y){var n=0,sx=0,sy=0,sxy=0,sxx=0,syy=0;
  for(var i=0;i<x.length;i++){if(x[i]!==null&&y[i]!==null){n++;sx+=x[i];sy+=y[i];sxy+=x[i]*y[i];sxx+=x[i]*x[i];syy+=y[i]*y[i];}}
  if(n<8)return null;var cov=sxy/n-sx/n*sy/n,vx=sxx/n-(sx/n)*(sx/n),vy=syy/n-(sy/n)*(sy/n);
  if(vx<=0||vy<=0)return null;return cov/Math.sqrt(vx*vy);}
function linSlope(a){var n=0,sx=0,sy=0,sxy=0,sxx=0;
  for(var i=0;i<a.length;i++){if(a[i]!==null&&isFinite(a[i])){n++;sx+=i;sy+=a[i];sxy+=i*a[i];sxx+=i*i;}}
  if(n<6)return null;var d=n*sxx-sx*sx;if(d===0)return null;return (n*sxy-sx*sy)/d;}

/* ---------- index ---------- */
var COUNTRIES = DATA.countries;
var C_BY = {}; COUNTRIES.forEach(function(c){C_BY[c.i]=c;});
var SERIES = DATA.series;
SERIES.forEach(function(s,i){ s.idx=i; s.pm={}; for(var k=0;k<s.p.length;k++){ s.pm[s.p[k][0]]=s.p[k]; } });
var BY_C = {}, BY_C_CM = {};
SERIES.forEach(function(s){
  (BY_C[s.c]=BY_C[s.c]||[]).push(s);
  var key=s.c+'|'+s.cm; (BY_C_CM[key]=BY_C_CM[key]||[]).push(s);
});
function cName(iso,lang){var c=C_BY[iso];return c?(lang==='ar'?c.ar:c.en):iso;}
function cRegion(iso,lang){var c=C_BY[iso];return c?(lang==='ar'?c.rar:c.ren):'';}
var CM_AR = DATA.commodity_ar||{};
function cmName(s,lang){ if(lang==='ar') return CM_AR[s.cm]||s.cm; return s.cm; }

var GROUP_EN={cereal:'Cereals and bread',oil:'Oils and fats',pulse:'Pulses',meat:'Meat, poultry and fish',dairy:'Dairy and eggs',vegetable:'Vegetables',fruit:'Fruit',sugar:'Sugar',other:'Other'};
var GROUP_AR={cereal:'الحبوب والخبز',oil:'الزيوت والدهون',pulse:'البقول',meat:'اللحوم والدواجن والأسماك',dairy:'الألبان والبيض',vegetable:'الخضروات',fruit:'الفواكه',sugar:'السكر',other:'أخرى'};
function groupOf(cm){var x=cm.toLowerCase();
  var k=['wheat','maize','rice','sorghum','millet','barley','teff','bulgur','couscous','semolina','macaroni','pasta','bread'];
  for(var i=0;i<k.length;i++){if(x.indexOf(k[i])>=0)return 'cereal';}
  if(x.indexOf('crude oil')>=0)return 'other';
  if(x.indexOf('oil')>=0)return 'oil';
  if(/beans|lentils|chickpeas|groundnuts|soybean|rapeseed|sunflowerseed|palmkernel/.test(x))return 'pulse';
  if(/chicken|beef|beaf|mutton|lamb|goat|camel|sheep|fish|poultry|meat/.test(x))return 'meat';
  if(/milk|egg|dairy|butter|cheese/.test(x))return 'dairy';
  if(/potato|tomato|onion|okra|eggplant|cabbage|cucumber/.test(x))return 'vegetable';
  if(/banana|apple|orange|date/.test(x))return 'fruit';
  if(x.indexOf('sugar')>=0)return 'sugar';
  return 'other';
}

/* ---------- series access ---------- */
var F={local:1,real:2,usd:3};
function valAt(s,ym,field){var r=s.pm[ym];if(!r)return null;var v=r[F[field]];return (v===null||v===undefined)?null:v;}
function lastObs(s,field){for(var i=s.p.length-1;i>=0;i--){var v=s.p[i][F[field]];if(v!==null&&v!==undefined)return {ym:s.p[i][0],v:v};}return null;}
function firstObs(s,field){for(var i=0;i<s.p.length;i++){var v=s.p[i][F[field]];if(v!==null&&v!==undefined)return {ym:s.p[i][0],v:v};}return null;}
function windowVals(s,field,fromYm,toYm){var out=[];for(var i=0;i<s.p.length;i++){var r=s.p[i];if(r[0]>=fromYm&&r[0]<=toYm){var v=r[F[field]];out.push({ym:r[0],v:(v===null||v===undefined)?null:v});}}return out;}
function hasReal(s){for(var i=s.p.length-1;i>=0;i--){if(s.p[i][2]!==null&&s.p[i][2]!==undefined)return true;}return false;}
function spanYears(s){var a=s.p[0][0],b=s.p[s.p.length-1][0];return ((ymY(b)*12+ymM(b))-(ymY(a)*12+ymM(a))+1)/12;}
function gaps(s){var have={};s.p.forEach(function(r){have[r[0]]=1;});
  var a=s.p[0][0],b=s.p[s.p.length-1][0],miss=[],cur=a;
  while(cur<=b){if(!have[cur])miss.push(cur);cur=addMonths(cur,1);}
  var longest=0,run=0;
  for(var i=0;i<miss.length;i++){run=(i>0&&miss[i]===addMonths(miss[i-1],1))?run+1:1;if(run>longest)longest=run;}
  return {missing:miss,count:miss.length,longest:longest,first:a,last:b,have:s.p.length};}
function latestCommon(s){ // latest month with local value
  var l=lastObs(s,'local'); return l?l.ym:null;
}
function seriesLabel(s,lang){return cmName(s,lang)+' — '+(lang==='ar'?'سوق ':'market ')+s.m;}

/* best series for a country+commodity: prefer National Average, then longest */
function pickSeries(iso,cm,ptype){
  var list=(BY_C_CM[iso+'|'+cm]||[]).filter(function(s){return !ptype||s.pt===ptype;});
  if(!list.length)return null;
  list.sort(function(a,b){
    var an=a.m==='National Average'?0:1, bn=b.m==='National Average'?0:1;
    if(an!==bn)return an-bn;
    return b.p.length-a.p.length;});
  return list[0];
}
function commoditiesOf(iso,filterFn){
  var out={};(BY_C[iso]||[]).forEach(function(s){out[s.cm]=(out[s.cm]||0)+1;});
  var keys=Object.keys(out);
  if(filterFn)keys=keys.filter(filterFn);
  return keys;
}
var STAPLE_ORDER=['Wheat (flour)','Wheat','Rice','Rice (unpackaged)','Rice (imported)','Maize','Maize (white)','Sorghum','Millet','Bread','Bread (Pita)','Sugar','Vegetable oil','Vegetable oil (refined)','Sunflower oil','Palm oil','Lentils','Beans','Chickpeas','Maize meal','Wheat (white)','Rice (packaged)','Rice (Egyptian, imported)','Beans (fava, Egyptian)','Vegetable Oil','Bread (Khoboz)','Wheat (imported)','Bread (white)','Bread (brown)','Maize (yellow)','Sorghum (white)','Teff (mixed)','Milk','Eggs','Potatoes','Onions','Tomatoes','Chicken','Chicken (meat)','Beef meat','Chicken meat','Sheep meat (fresh)','Fish (carp, fresh)','Mutton meat','Goat meat','Camel meat','Bananas','Apples','Oranges','Dates','Couscous','Pasta','Semolina','Bulgur (Brown)'];
function topCommodities(iso,n){
  var avail=commoditiesOf(iso);
  var ranked=STAPLE_ORDER.filter(function(c){return avail.indexOf(c)>=0;});
  avail.forEach(function(c){if(ranked.indexOf(c)<0)ranked.push(c);});
  // require a workable series (>=24 points)
  return ranked.filter(function(c){var s=pickSeries(iso,c);return s&&s.p.length>=24;}).slice(0,n);
}

/* ---------- analysis recipes ---------- */
function L(en,ar){return {en:en,ar:ar};}
function unitTxt(s){return s.un==='1 unit'?'per unit':('/'+s.un);}

function baseIndicator(s,lang,field){
  var b=field==='real'?'real':(field==='usd'?'usd':'local');
  if(lang==='ar'){
    if(b==='real')return 'السعر الحقيقي ('+ (CM_AR[s.cm]||s.cm) +') — '+s.cur+' لكل '+s.un+' — معدّل بمؤشر أسعار المستهلك في المصدر';
    if(b==='usd')return 'السعر بالدولار ('+ (CM_AR[s.cm]||s.cm) +') — دولار لكل '+s.un+' بسعر صرف المصدر';
    return 'السعر الاسمي ('+ (CM_AR[s.cm]||s.cm) +') — '+s.cur+' لكل '+s.un;
  }
  if(b==='real')return 'Real price of '+s.cm+' — '+s.cur+' per '+s.un+', deflated with the source CPI series';
  if(b==='usd')return 'US dollar price of '+s.cm+' — USD per '+s.un+' at the source exchange rate';
  return 'Nominal price of '+s.cm+' — '+s.cur+' per '+s.un;
}

function changeAnalysis(o){
  var s=o.s, field=o.field;
  var L1=lastObs(s,field); if(!L1) return null;
  var y0=addMonths(L1.ym,-o.months);
  var V0=valAt(s,y0,field);
  if(V0===null) return null;
  var ch=pct(V0,L1.v);
  var isReal=field==='real';
  var basisEn=isReal?'real':(field==='usd'?'dollar':'nominal');
  var basisAr=isReal?'الحقيقي':(field==='usd'?'بالدولار':'الاسمي');
  var cmEn=s.cm, cmAr=CM_AR[s.cm]||s.cm, cnEn=C_BY[s.c].en, cnAr=C_BY[s.c].ar;
  var verbEn=ch>0?'rose':(ch<0?'fell':'was unchanged');
  var verbAr=ch>0?'ارتفع':(ch<0?'انخفض':'لم يتغيّر');
  var titleEn=o.months+'-month change in the '+basisEn+' price of '+cmEn+' in '+cnEn+' ('+fmtMonth(y0,'en')+' to '+fmtMonth(L1.ym,'en')+')';
  var titleAr='تغيّر السعر '+basisAr+' لـ'+cmAr+' في '+cnAr+' خلال '+o.months+' شهرًا ('+fmtMonth(y0,'ar')+' إلى '+fmtMonth(L1.ym,'ar')+')';
  var formEn='(P '+fmtMonth(L1.ym,'en')+' ÷ P '+fmtMonth(y0,'en')+' − 1) × 100\n= ('+num(L1.v)+' ÷ '+num(V0)+' − 1) × 100 = '+(ch>=0?'+':'')+ch.toFixed(1)+'%';
  var formAr='(سعر '+fmtMonth(L1.ym,'ar')+' ÷ سعر '+fmtMonth(y0,'ar')+' − 1) × 100\n= ('+num(L1.v)+' ÷ '+num(V0)+' − 1) × 100 = '+(ch>=0?'+':'')+ch.toFixed(1)+'%';
  var asmpEn='Both months come from the same series ('+s.src+'), the same unit ('+s.un+') and the same market, so the two prices are like-for-like. No seasonal adjustment is applied; a '+o.months+'-month gap removes the calendar-month effect.';
  var asmpAr='الشهران من السلسلة نفسها ('+s.src+') وبالوحدة نفسها ('+s.un+') وفي السوق نفسه، فالمقارنة متكافئة. لا يوجد تعديل موسمي؛ الفارق '+o.months+' شهرًا يلغي أثر الشهر الميلادي نفسه.';
  var concEn, concAr;
  if(isReal){
    if(ch>=25){concEn='Real prices rose far faster than the country\'s general consumer price level, so this item is taking a growing share of a fixed food budget: a household buying the same quantity gives up more of everything else. A rise this size is a food-security signal, not a statistical wobble.';
               concAr='ارتفعت الأسعار الحقيقية بوتيرة أسرع بكثير من المستوى العام لأسعار المستهلك، فبات هذا الصنف يأخذ حصة متزايدة من ميزانية غذاء ثابتة: الأسرة التي تشتري الكمية نفسها تتنازل عن قدر أكبر من كل شيء آخر. زيادة بهذا الحجم إشارة أمن غذائي وليست تذبذبًا إحصائيًا.';}
    else if(ch>=10){concEn='The rise beat the deflator, so the item became dearer in purchasing-power terms, not merely in cash. Real gains of this size usually reach the poorest households first, because staples take a larger share of their spending.';
                    concAr='تجاوز الارتفاع أثر التضخم العام، فأصبح الصنف أغلى بقدرته الشرائية وليس نقدًا فقط. الزيادات الحقيقية بهذا الحجم تصل عادة إلى أفقر الأسر أولًا لأن الغذاء الأساسي يمثل حصة أكبر من إنفاقها.';}
    else if(ch>=3){concEn='A real rise of this size is modest but one-directional: the item is drifting up faster than the general price level, which erodes budgets slowly rather than abruptly.';
                   concAr='زيادة حقيقية بهذا الحجم محدودة لكنها في اتجاه واحد: الصنف يزحف صعودًا أسرع من المستوى العام للأسعار، ما يستهلك الميزانيات ببطء لا بصدمة.';}
    else if(ch>-3){concEn='Real prices are effectively flat: the item moved with the general price level, so relative affordability did not change. Nominal movement here is inflation, not scarcity.';
                   concAr='الأسعار الحقيقية مستوية عمليًا: تحرّك الصنف مع المستوى العام للأسعار، فلم تتغيّر قدرته الشرائية النسبية. الحركة الاسمية هنا تضخم وليست ندرة.';}
    else if(ch>-10){concEn='Real prices fell, so the item became cheaper relative to other goods and services. That usually points to supply recovering or to a policy that held the price below general inflation.';
                    concAr='انخفضت الأسعار الحقيقية، فأصبح الصنف أرخص قياسًا إلى السلع والخدمات الأخرى. هذا يشير عادة إلى تعافٍ في الإمداد أو سياسة أبقت السعر دون التضخم العام.';}
    else {concEn='The real fall is large enough to change behaviour: this item is now materially cheaper in purchasing-power terms than a year ago, the opposite of a food-price crisis for this product.';
          concAr='الانخفاض الحقيقي كبير بما يكفي لتغيير السلوك: الصنف الآن أرخص ماديًا بقدرته الشرائية من قبل عام، وهو عكس أزمة أسعار غذاء بالنسبة لهذا المنتج.';}
  } else {
    if(ch>=20){concEn='A nominal jump of this size, before any deflating, is what pushes a staple into the news: it is large enough that traders and households notice it within weeks, and it usually reflects a currency move or a supply shock rather than ordinary seasonality.';
               concAr='قفزة اسمية بهذا الحجم، قبل أي تعديل تضخمي، هي ما يضع الغذاء الأساسي في صدارة الأخبار: كبيرة بما يلاحظها التجار والأسر في أسابيع، وتعكس عادة حركة عملة أو صدمة إمداد لا موسمية عادية.';}
    else if(ch>=5){concEn='The nominal rise is meaningful but within the range a general inflation rate can produce; the real change in the same section is the test of whether households actually lost ground.';
                   concAr='الارتفاع الاسمي معتبر لكنه داخل المدى الذي يمكن أن ينتجه معدل تضخم عام؛ التغيّر الحقيقي في القسم نفسه هو الاختبار لما إذا كانت الأسر خسرت فعلًا.';}
    else if(ch>-5){concEn='Nominal prices moved little, which for a staple usually means an administered or subsidised price, or a market with heavy public supply.';
                   concAr='تحركت الأسعار الاسمية قليلًا، وهذا في الغذاء الأساسي يعني عادة سعرًا مُدارًا أو مدعومًا، أو سوقًا يغلب عليها العرض العام.';}
    else {concEn='Nominal prices fell. In local-currency terms the item is cheaper than a year ago, which is unusual for a staple unless supply recovered sharply or the price was administratively cut.';
          concAr='انخفضت الأسعار الاسمية. الصنف أرخص بالعملة المحلية من قبل عام، وهذا غير معتاد في الغذاء الأساسي إلا إذا تعافى الإمداد بحدة أو خُفّض السعر إداريًا.';}
  }
  return {
    s:s, field:field, iso:s.c, cm:s.cm, sec:o.sec, tag:o.tag||'change', months:o.months,
    indicator:L(baseIndicator(s,'en',field)+' ('+s.src+')', baseIndicator(s,'ar',field)+' ('+s.src+')'),
    year:(ymY(y0)+'-'+ymY(L1.ym)),
    title:L(titleEn,titleAr),
    value:L(verbEn+' '+Math.abs(ch).toFixed(1)+'%',verbAr+' '+Math.abs(ch).toFixed(1)+'%'),
    figure:ch, unitPct:true,
    formula:L(formEn,formAr),
    assumption:L(asmpEn,asmpAr),
    conclusion:L(concEn,concAr),
    chart:windowVals(s,field,addMonths(L1.ym,-Math.max(o.months,12)*2),L1.ym).filter(function(x){return x.v!==null;}),
    from:{ym:y0,v:V0}, to:{ym:L1.ym,v:L1.v}
  };
}

function anomalyAnalysis(o){
  var s=o.s, field=hasReal(s)?'real':'local';
  var L1=lastObs(s,field); if(!L1)return null;
  var m=ymM(L1.ym), sameMonth=[];
  for(var y=ymY(L1.ym)-1;y>=ymY(L1.ym)-5;y--){var v=valAt(s,y*100+m,field);if(v!==null)sameMonth.push({ym:y*100+m,v:v});}
  if(sameMonth.length<3)return null;
  var avg=mean(sameMonth.map(function(x){return x.v;}));
  if(!avg)return null;
  var dev=pct(avg,L1.v);
  var cmEn=s.cm, cmAr=CM_AR[s.cm]||s.cm, cnEn=C_BY[s.c].en, cnAr=C_BY[s.c].ar;
  var basisEn=field==='real'?'real':'nominal', basisAr=field==='real'?'الحقيقي':'الاسمي';
  var listEn=sameMonth.map(function(x){return fmtMonth(x.ym,'en')+' '+num(x.v);}).join(', ');
  var listAr=sameMonth.map(function(x){return fmtMonth(x.ym,'ar')+' '+num(x.v);}).join('، ');
  var formEn='(P '+fmtMonth(L1.ym,'en')+' ÷ mean of the same calendar month in the 5 previous years − 1) × 100\n= ('+num(L1.v)+' ÷ '+num(avg)+' − 1) × 100 = '+(dev>=0?'+':'')+dev.toFixed(1)+'%\nsame-month values used: '+listEn;
  var formAr='(سعر '+fmtMonth(L1.ym,'ar')+' ÷ متوسط الشهر نفسه في الأعوام الخمسة السابقة − 1) × 100\n= ('+num(L1.v)+' ÷ '+num(avg)+' − 1) × 100 = '+(dev>=0?'+':'')+dev.toFixed(1)+'%\nالقيم المستخدمة: '+listAr;
  var asmpEn='The previous readings of the same calendar month stand in for what this month normally costs, which removes seasonality. Years missing from the source are left out, not filled: '+sameMonth.length+' of 5 years were available.';
  var asmpAr='قراءات الشهر الميلادي نفسه في الأعوام السابقة تمثل السعر المعتاد لهذا الشهر، وهو ما يلغي الموسمية. الأعوام الغائبة من المصدر تُستبعد ولا تُملأ: توفّر '+sameMonth.length+' من 5 أعوام.';
  var concEn,concAr;
  if(dev>=30){concEn='At '+dev.toFixed(0)+'% above its own seasonal norm, this month is outside anything the last five years produced for the same calendar month. That is the shape of a genuine price shock, and it is the condition the early-warning screen flags as a high alert.';
              concAr='بزيادة '+dev.toFixed(0)+'% عن معدله الموسمي، يقع هذا الشهر خارج كل ما أنتجته الأعوام الخمسة الماضية للشهر نفسه. هذا شكل صدمة سعرية حقيقية، وهو الشرط الذي تصنّفه شاشة الإنذار المبكر إنذارًا مرتفعًا.';}
  else if(dev>=15){concEn='The month sits well above its seasonal norm, a warning rather than a crisis: either supply is short in this market or the price has been reset by currency or fuel costs.';
                   concAr='الشهر أعلى بوضوح من معدله الموسمي، وهو تحذير لا أزمة: إما أن الإمداد شحيح في هذا السوق أو أن السعر أُعيد تسعيره بسبب العملة أو الوقود.';}
  else if(dev>=5){concEn='A modest premium over the seasonal norm. Prices are elevated but inside the range the last five years already showed for this month.';
                  concAr='علاوة محدودة على المعدل الموسمي. الأسعار مرتفعة لكنها داخل المدى الذي أظهرته الأعوام الخمسة الماضية لهذا الشهر.';}
  else if(dev>-5){concEn='Prices are in line with their own seasonal norm, so nothing unusual happened this month: the level is explained by the calendar, not by a new shock.';
                  concAr='الأسعار متوافقة مع معدلها الموسمي، فلا شيء غير معتاد حدث هذا الشهر: المستوى يفسره التقويم لا صدمة جديدة.';}
  else if(dev>-15){concEn='Prices are below their seasonal norm, which points to good supply or a market that has not yet absorbed a general price rise.';
                   concAr='الأسعار دون معدلها الموسمي، ما يشير إلى إمداد جيد أو سوق لم يستوعب بعد زيادة عامة في الأسعار.';}
  else {concEn='Prices are far below their own seasonal norm, an unusual condition that usually follows a bumper harvest or a market cut off from its usual buyers.';
        concAr='الأسعار أدنى بكثير من معدلها الموسمي، وهي حالة غير معتادة تتبع عادة حصادًا وفيرًا أو سوقًا انقطع عن مشتريه المعتادين.';}
  return {
    s:s, field:field, iso:s.c, cm:s.cm, sec:o.sec, tag:'anomaly',
    indicator:L('Seasonal anomaly of the '+basisEn+' price of '+cmEn+' - deviation from the same calendar month in the previous five years ('+s.src+')',
                'الشذوذ الموسمي للسعر '+basisAr+' لـ'+cmAr+' - الانحراف عن الشهر الميلادي نفسه في الأعوام الخمسة السابقة ('+s.src+')'),
    year:String(ymY(L1.ym)),
    title:L('Seasonal anomaly: '+cmEn+' in '+cnEn+' is '+(dev>=0?'above':'below')+' its own 5-year norm by '+Math.abs(dev).toFixed(1)+'% ('+fmtMonth(L1.ym,'en')+')',
            'الشذوذ الموسمي: '+cmAr+' في '+cnAr+' '+(dev>=0?'أعلى':'أدنى')+' من معدله الخمسي بنسبة '+Math.abs(dev).toFixed(1)+'% ('+fmtMonth(L1.ym,'ar')+')'),
    value:L((dev>=0?'+':'')+dev.toFixed(1)+'% vs 5-year norm',(dev>=0?'+':'')+dev.toFixed(1)+'% عن المعدل الخمسي'),
    figure:dev, unitPct:true,
    formula:L(formEn,formAr), assumption:L(asmpEn,asmpAr), conclusion:L(concEn,concAr),
    chart:sameMonth.concat([{ym:L1.ym,v:L1.v}]).sort(function(a,b){return a.ym-b.ym;})
  };
}

function volatilityAnalysis(o){
  var s=o.s, field=hasReal(s)?'real':'local';
  var L1=lastObs(s,field); if(!L1)return null;
  var vals=windowVals(s,field,addMonths(L1.ym,-59),L1.ym).map(function(x){return x.v;}).filter(function(v){return v!==null;});
  if(vals.length<24)return null;
  var m=mean(vals), d=sd(vals); if(!m||!d)return null;
  var cv=d/m*100;
  var cmEn=s.cm, cmAr=CM_AR[s.cm]||s.cm, cnEn=C_BY[s.c].en, cnAr=C_BY[s.c].ar;
  var concEn,concAr;
  if(cv>=30){concEn='A coefficient of variation of '+cv.toFixed(0)+'% is high for a monthly staple series: the price swings by roughly a third of its own average, which makes planning hard for buyers and sellers alike and usually signals thin markets or currency instability.';
             concAr='معامل تباين '+cv.toFixed(0)+'% مرتفع لسلسلة شهرية لسلعة أساسية: يتأرجح السعر بنحو ثلث متوسطه، ما يعقّد التخطيط للمشترين والبائعين ويشير عادة إلى أسواق رقيقة أو تقلبات عملة.';}
  else if(cv>=15){concEn='Moderate volatility: monthly readings move around a sixth of the average, enough that a single month should not be read as a trend.';
                  concAr='تقلب متوسط: تتحرك القراءات الشهرية حول سدس المتوسط، بما يكفي لعدم قراءة شهر واحد كاتجاه.';}
  else {concEn='Low volatility for a food staple: the series moves in small steps, the typical pattern of an administered, subsidised or heavily imported-and-resold price.';
        concAr='تقلب منخفض لسلعة غذائية أساسية: تتحرك السلسلة بخطوات صغيرة، وهو النمط المعتاد لسعر مُدار أو مدعوم أو مستورد ويُعاد بيعه عبر قنوات منظمة.';}
  return {
    s:s, field:field, iso:s.c, cm:s.cm, sec:o.sec, tag:'volatility',
    indicator:L('Coefficient of variation of the real price of '+cmEn+' over 60 months ('+s.src+')','معامل التباين للسعر الحقيقي لـ'+cmAr+' خلال 60 شهرًا ('+s.src+')'),
    year:(ymY(addMonths(L1.ym,-59))+'-'+ymY(L1.ym)),
    title:L('Volatility of '+cmEn+' in '+cnEn+': coefficient of variation '+cv.toFixed(1)+'% over 60 months','تقلب '+cmAr+' في '+cnAr+': معامل التباين '+cv.toFixed(1)+'% خلال 60 شهرًا'),
    value:L(cv.toFixed(1)+'% (mean '+num(m)+', sd '+num(d)+')',cv.toFixed(1)+'% (المتوسط '+num(m)+'، الانحراف المعياري '+num(d)+')'),
    figure:cv, unitPct:true,
    formula:L('CV = (standard deviation ÷ mean) × 100\n= ('+num(d)+' ÷ '+num(m)+') × 100 = '+cv.toFixed(1)+'%\nover '+vals.length+' published monthly observations',
              'معامل التباين = (الانحراف المعياري ÷ المتوسط) × 100\n= ('+num(d)+' ÷ '+num(m)+') × 100 = '+cv.toFixed(1)+'%\nعلى '+vals.length+' مشاهدة شهرية منشورة'),
    assumption:L('Only months actually published are used; missing months are not interpolated, so the variation shown is the variation the source recorded.',
                 'تُستخدم الأشهر المنشورة فقط؛ الأشهر الناقصة لا تُستكمل، فالتغير المعروض هو ما سجله المصدر.'),
    conclusion:L(concEn,concAr),
    chart:windowVals(s,field,addMonths(L1.ym,-59),L1.ym).filter(function(x){return x.v!==null;})
  };
}

function fxAnalysis(o){
  var s=o.s;
  var Ln=lastObs(s,'local'), Lu=lastObs(s,'usd');
  if(!Ln||!Lu)return null;
  var ym=Math.min(Ln.ym,Lu.ym);
  var v0n=valAt(s,addMonths(ym,-12),'local'), v1n=valAt(s,ym,'local');
  var v0u=valAt(s,addMonths(ym,-12),'usd'), v1u=valAt(s,ym,'usd');
  if(v0n===null||v1n===null||v0u===null||v1u===null)return null;
  var chn=pct(v0n,v1n), chu=pct(v0u,v1u), gap=chn-chu;
  var cmEn=s.cm, cmAr=CM_AR[s.cm]||s.cm, cnEn=C_BY[s.c].en, cnAr=C_BY[s.c].ar;
  var fx0=v0n/v0u, fx1=v1n/v1u;
  var concEn,concAr;
  if(gap>=10){concEn='The local-currency price rose '+chn.toFixed(0)+'% while the dollar price rose only '+chu.toFixed(0)+'%: most of the increase is the currency, not the food. The implied exchange rate moved from '+num(fx0)+' to '+num(fx1)+' '+s.cur+' per dollar. For an importing country this is the costlier channel, because the world price is flat while the domestic bill rises in local money.';
              concAr='ارتفع السعر بالعملة المحلية '+chn.toFixed(0)+'% بينما ارتفع بالدولار '+chu.toFixed(0)+'% فقط: معظم الزيادة في العملة لا في الغذاء. تحرك سعر الصرف الضمني من '+num(fx0)+' إلى '+num(fx1)+' '+s.cur+' للدولار. في بلد مستورد هذه هي القناة الأغلى: سعر العالم مستقر بينما ترتفع الفاتورة المحلية.';}
  else if(gap<=-10){concEn='The dollar price rose '+chu.toFixed(0)+'% while the local price rose '+chn.toFixed(0)+'%: the currency strengthened, cushioning the import bill. The world market, not the exchange rate, moved this price.';
                    concAr='ارتفع سعر الدولار '+chu.toFixed(0)+'% بينما ارتفع السعر المحلي '+chn.toFixed(0)+'%: قويت العملة فخففت فاتورة الاستيراد. الذي حرّك السعر هو السوق العالمي لا سعر الصرف.';}
  else {concEn='Local and dollar prices moved within '+Math.abs(gap).toFixed(0)+' percentage points of each other, so the exchange rate explains little of the change; the driver was the commodity itself.';
        concAr='تحرك السعران المحلي والدولاري بفارق '+Math.abs(gap).toFixed(0)+' نقطة مئوية، فسعر الصرف يفسّر القليل من التغيّر؛ المحرّك كان السلعة نفسها.';}
  return {
    s:s, field:'local', iso:s.c, cm:s.cm, sec:o.sec, tag:'fx',
    indicator:L('Currency versus commodity effect in the price of '+cmEn+' ('+s.cur+' and USD, '+s.src+')','أثر العملة مقابل السلعة في سعر '+cmAr+' ('+s.cur+' والدولار، '+s.src+')'),
    year:(ymY(addMonths(ym,-12))+'-'+ymY(ym)),
    title:L('How much of the rise in '+cmEn+' in '+cnEn+' is the currency: '+chn.toFixed(1)+'% in '+s.cur+' against '+chu.toFixed(1)+'% in USD','كم من ارتفاع '+cmAr+' في '+cnAr+' هو العملة: '+chn.toFixed(1)+'% بـ'+s.cur+' مقابل '+chu.toFixed(1)+'% بالدولار'),
    value:L('local '+pctTxt(chn)+' vs USD '+pctTxt(chu)+' (gap '+pctTxt(gap)+' pp)','المحلي '+pctTxt(chn)+' مقابل الدولار '+pctTxt(chu)+' (فارق '+pctTxt(gap)+' نقطة)'),
    figure:gap, unitPct:true,
    formula:L('local change = ('+num(v1n)+' ÷ '+num(v0n)+' − 1) × 100 = '+pctTxt(chn)+'\nUSD change = ('+num(v1u)+' ÷ '+num(v0u)+' − 1) × 100 = '+pctTxt(chu)+'\ncurrency effect = local - USD = '+pctTxt(gap)+' percentage points',
              'التغيّر المحلي = ('+num(v1n)+' ÷ '+num(v0n)+' − 1) × 100 = '+pctTxt(chn)+'\nتغيّر الدولار = ('+num(v1u)+' ÷ '+num(v0u)+' − 1) × 100 = '+pctTxt(chu)+'\nأثر العملة = المحلي - الدولار = '+pctTxt(gap)+' نقطة مئوية'),
    assumption:L('The USD figure is the source\'s own conversion at its own exchange rate for each month, so the difference isolates currency movement plus any revision in that rate. No parallel-market rate is used.',
                 'قيمة الدولار هي تحويل المصدر بسعر صرفه لكل شهر، فالفارق يعزل حركة العملة وأي تعديل في ذلك السعر. لا يُستخدم سعر السوق الموازية.'),
    conclusion:L(concEn,concAr),
    chart:windowVals(s,'local',addMonths(ym,-24),ym).filter(function(x){return x.v!==null;})
  };
}

function peakAnalysis(o){
  var s=o.s, field=hasReal(s)?'real':'local';
  var L1=lastObs(s,field); if(!L1)return null;
  var mx=null;
  for(var i=0;i<s.p.length;i++){var v=s.p[i][F[field]];if(v!==null&&v!==undefined&&(mx===null||v>mx.v))mx={ym:s.p[i][0],v:v};}
  if(!mx)return null;
  var disc=pct(mx.v,L1.v);
  var cmEn=s.cm, cmAr=CM_AR[s.cm]||s.cm, cnEn=C_BY[s.c].en, cnAr=C_BY[s.c].ar;
  var basisEn=field==='real'?'real':'nominal', basisAr=field==='real'?'الحقيقي':'الاسمي';
  var concEn,concAr;
  if(disc>-3){concEn='The latest reading is at or above every previous reading in the series: a record level for '+cnEn+', which means the market has no recent lower reference price to fall back to.';
              concAr='القراءة الأخيرة عند أعلى مستوى في السلسلة أو فوقه: مستوى قياسي لـ'+cnAr+'، أي أن السوق لا يملك سعرًا مرجعيًا أدنى حديثًا يعود إليه.';}
  else if(disc>-15){concEn='Prices are '+Math.abs(disc).toFixed(0)+'% below the record set in '+fmtMonth(mx.ym,'en')+', so the market has cooled but has not returned to pre-peak levels; the record remains the reference households remember.';
                   concAr='الأسعار أدنى بنسبة '+Math.abs(disc).toFixed(0)+'% من الرقم القياسي المسجل في '+fmtMonth(mx.ym,'ar')+': هدأ السوق لكنه لم يعد إلى مستويات ما قبل الذروة، ويبقى الرقم القياسي هو المرجع الذي تتذكره الأسر.';}
  else {concEn='At '+Math.abs(disc).toFixed(0)+'% below the '+fmtMonth(mx.ym,'en')+' peak, the price has genuinely retreated, the pattern of a shock that has been absorbed rather than one that persists.';
        concAr='بانخفاض '+Math.abs(disc).toFixed(0)+'% عن ذروة '+fmtMonth(mx.ym,'ar')+'، تراجعت الأسعار فعليًا، وهو نمط صدمة امتصّها السوق لا صدمة مستمرة.';}
  return {
    s:s, field:field, iso:s.c, cm:s.cm, sec:o.sec, tag:'peak',
    indicator:L('Distance from the record '+basisEn+' price of '+cmEn+' ('+s.src+')','المسافة عن أعلى سعر '+basisAr+' مسجل لـ'+cmAr+' ('+s.src+')'),
    year:(ymY(mx.ym)+'-'+ymY(L1.ym)),
    title:L('Record and latest: '+cmEn+' in '+cnEn+' is '+Math.abs(disc).toFixed(1)+'% below its '+fmtMonth(mx.ym,'en')+' peak','الرقم القياسي والأحدث: '+cmAr+' في '+cnAr+' أدنى بنسبة '+Math.abs(disc).toFixed(1)+'% من ذروة '+fmtMonth(mx.ym,'ar')),
    value:L(num(L1.v)+' vs peak '+num(mx.v)+' ('+fmtMonth(mx.ym,'en')+')',num(L1.v)+' مقابل الذروة '+num(mx.v)+' ('+fmtMonth(mx.ym,'ar')+')'),
    figure:disc, unitPct:true,
    formula:L('(latest ÷ record − 1) × 100 = ('+num(L1.v)+' ÷ '+num(mx.v)+' − 1) × 100 = '+disc.toFixed(1)+'%',
              '(الأحدث ÷ الذروة − 1) × 100 = ('+num(L1.v)+' ÷ '+num(mx.v)+' − 1) × 100 = '+disc.toFixed(1)+'%'),
    assumption:L('The record is the highest month actually published in this series since '+fmtMonth(s.p[0][0],'en')+'. The series has '+s.p.length+' published months, and gaps are not treated as missing peaks.',
                 'الذروة هي أعلى شهر منشور فعليًا في السلسلة منذ '+fmtMonth(s.p[0][0],'ar')+'. عدد الأشهر المنشورة '+s.p.length+'، والفجوات لا تُعامَل كقمم مفقودة.'),
    conclusion:L(concEn,concAr),
    chart:s.p.filter(function(r){return r[F[field]]!==null;}).map(function(r){return {ym:r[0],v:r[F[field]]};})
  };
}

function gapAnalysis(o){
  var s=o.s, g=gaps(s);
  var cmEn=s.cm, cmAr=CM_AR[s.cm]||s.cm, cnEn=C_BY[s.c].en, cnAr=C_BY[s.c].ar;
  var share=g.count/(g.have+g.count)*100;
  var concEn,concAr;
  if(g.count===0){concEn='This series is complete between '+fmtMonth(g.first,'en')+' and '+fmtMonth(g.last,'en')+', so every month-on-month comparison in this project rests on a published value.';
                  concAr='هذه السلسلة كاملة بين '+fmtMonth(g.first,'ar')+' و'+fmtMonth(g.last,'ar')+'، فكل مقارنة شهرية في هذا المشروع تقوم على قيمة منشورة.';}
  else if(share>=20){concEn='One month in five is missing. That is enough to break any comparison that has to cross the hole: where a 12-month comparison needs a missing month, this project reports a gap instead of estimating, so the reach of the analyses on this series is limited by what the source published.';
                     concAr='شهر من كل خمسة غائب. هذا يكفي لكسر أي مقارنة تعبر الفجوة: وحيث تحتاج المقارنة شهرًا غائبًا يعرض المشروع فجوة بدلًا من التقدير، فتكون تغطية التحليلات على هذه السلسلة محدودة بما نشره المصدر.';}
  else if(share>=5){concEn='Coverage is good but not complete: '+g.count+' months are missing and the longest uninterrupted hole is '+g.longest+' months. Figures that need those months are marked as gaps.';
                    concAr='التغطية جيدة لكنها غير كاملة: '+g.count+' شهرًا غائب وأطول فراغ متصل '+g.longest+' أشهر. الأرقام التي تحتاج تلك الأشهر تُعلَّم كفجوات.';}
  else {concEn='Only '+g.count+' of '+(g.have+g.count)+' months are missing, normal for a monthly market series, and it does not change any conclusion here.';
        concAr=''+g.count+' فقط من '+(g.have+g.count)+' شهرًا غائب، وهو أمر طبيعي في سلسلة سوقية شهرية ولا يغيّر أي نتيجة هنا.';}
  return {
    s:s, field:'local', iso:s.c, cm:s.cm, sec:o.sec, tag:'gap',
    indicator:L('Data completeness of the '+cmEn+' series in '+cnEn+' ('+s.src+')','اكتمال بيانات سلسلة '+cmAr+' في '+cnAr+' ('+s.src+')'),
    year:(ymY(g.first)+'-'+ymY(g.last)),
    title:L('Coverage: '+g.count+' missing months for '+cmEn+' in '+cnEn+' ('+share.toFixed(1)+'% of the span)','التغطية: '+g.count+' شهرًا غائبًا لـ'+cmAr+' في '+cnAr+' ('+share.toFixed(1)+'% من المدى)'),
    value:L(share.toFixed(1)+'% of the span is missing ('+g.count+' of '+(g.have+g.count)+' months); longest gap '+g.longest+' months',share.toFixed(1)+'% من المدى غائب ('+g.count+' من '+(g.have+g.count)+' شهرًا)؛ أطول فجوة '+g.longest+' أشهر'),
    figure:share, unitPct:true,
    formula:L('published = '+g.have+'\nspan = '+fmtMonth(g.first,'en')+' to '+fmtMonth(g.last,'en')+' = '+(g.have+g.count)+' months\nmissing = span − published = '+g.count+'\nshare missing = '+g.count+' ÷ '+(g.have+g.count)+' × 100 = '+share.toFixed(1)+'%',
              'المنشور = '+g.have+'\nالمدى = '+fmtMonth(g.first,'ar')+' إلى '+fmtMonth(g.last,'ar')+' = '+(g.have+g.count)+' شهرًا\nالغائب = المدى - المنشور = '+g.count+'\nنسبة الغياب = '+g.count+' ÷ '+(g.have+g.count)+' × 100 = '+share.toFixed(1)+'%'),
    assumption:L('A month counts as published only when the source returns a price for it. A published zero between two positive prices is treated as a gap (see the data-quality log), never as a price of zero.',
                 'يُعدّ الشهر منشورًا فقط إذا أعاد المصدر سعرًا له. الصفر المنشور بين سعرين موجبين يُعامَل كفجوة (انظر سجل جودة البيانات) وليس سعرًا صفريًا.'),
    conclusion:L(concEn,concAr),
    chart:null
  };
}

function seasonalityAnalysis(o){
  var s=o.s, field=hasReal(s)?'real':'local';
  var L1=lastObs(s,field); if(!L1)return null;
  var byM={};for(var m=1;m<=12;m++)byM[m]=[];
  var from=addMonths(L1.ym,-119);
  for(var i=0;i<s.p.length;i++){var r=s.p[i];if(r[0]>=from&&r[F[field]]!==null&&r[F[field]]!==undefined){byM[ymM(r[0])].push(r[F[field]]);}}
  var avgs={},n=0;
  for(var m2=1;m2<=12;m2++){var a=byM[m2];if(a.length>=3){avgs[m2]=mean(a);n++;}}
  if(n<8)return null;
  var keys=Object.keys(avgs).map(Number);
  var hi=keys.reduce(function(p,c){return avgs[c]>avgs[p]?c:p;},keys[0]);
  var lo=keys.reduce(function(p,c){return avgs[c]<avgs[p]?c:p;},keys[0]);
  var ratio=avgs[hi]/avgs[lo]*100-100;
  var cmEn=s.cm, cmAr=CM_AR[s.cm]||s.cm, cnEn=C_BY[s.c].en, cnAr=C_BY[s.c].ar;
  var concEn,concAr;
  if(ratio>=25){concEn='The calendar explains a quarter of the price level: '+MONTHS_EN[hi-1]+' averages '+ratio.toFixed(0)+'% above '+MONTHS_EN[lo-1]+'. A month-on-month jump inside that band is season, not a shock, and any policy that reads one month as a trend will over-react every year.';
                concAr='التقويم يفسّر ربع مستوى السعر: متوسط '+MONTHS_AR[hi-1]+' أعلى بنسبة '+ratio.toFixed(0)+'% من '+MONTHS_AR[lo-1]+'. أي قفزة شهرية داخل هذا النطاق موسم لا صدمة، وأي سياسة تقرأ شهرًا واحدًا كاتجاه ستفرط في رد الفعل كل عام.';}
  else if(ratio>=10){concEn='Seasonality is present but moderate: about '+ratio.toFixed(0)+'% between the best and worst month, which matters for the timing of purchases but not for the level of the annual bill.';
                     concAr='الموسمية موجودة لكنها معتدلة: نحو '+ratio.toFixed(0)+'% بين أفضل شهر وأسوئه، وهذا يهم في توقيت الشراء لا في مستوى الفاتورة السنوية.';}
  else {concEn='Seasonality is weak for this item: the best and worst months differ by only '+ratio.toFixed(0)+'%, the pattern of a processed or imported product rather than a fresh harvest item.';
        concAr='الموسمية ضعيفة لهذا الصنف: أفضل شهر وأسوئه يفترقان بـ'+ratio.toFixed(0)+'% فقط، وهو نمط منتج مصنّع أو مستورد لا منتج حصاد طازج.';}
  return {
    s:s, field:field, iso:s.c, cm:s.cm, sec:o.sec, tag:'seasonality',
    indicator:L('Seasonal index of the real price of '+cmEn+' - average by calendar month over the last 10 years ('+s.src+')','المؤشر الموسمي للسعر الحقيقي لـ'+cmAr+' - المتوسط حسب الشهر الميلادي خلال آخر 10 أعوام ('+s.src+')'),
    year:(ymY(from)+'-'+ymY(L1.ym)),
    title:L('Seasonality of '+cmEn+' in '+cnEn+': '+MONTHS_EN[hi-1]+' is '+ratio.toFixed(0)+'% above '+MONTHS_EN[lo-1],'موسمية '+cmAr+' في '+cnAr+': '+MONTHS_AR[hi-1]+' أعلى بنسبة '+ratio.toFixed(0)+'% من '+MONTHS_AR[lo-1]),
    value:L('peak '+MONTHS_EN[hi-1]+' '+num(avgs[hi])+', trough '+MONTHS_EN[lo-1]+' '+num(avgs[lo])+', spread '+ratio.toFixed(1)+'%','الذروة '+MONTHS_AR[hi-1]+' '+num(avgs[hi])+'، القاع '+MONTHS_AR[lo-1]+' '+num(avgs[lo])+'، الفارق '+ratio.toFixed(1)+'%'),
    figure:ratio, unitPct:true,
    formula:L('monthly average = mean of every published reading of that calendar month\nspread = (avg('+MONTHS_EN[hi-1]+') - avg('+MONTHS_EN[lo-1]+')) ÷ avg('+MONTHS_EN[lo-1]+') × 100\n= ('+num(avgs[hi])+' - '+num(avgs[lo])+') ÷ '+num(avgs[lo])+' × 100 = '+ratio.toFixed(1)+'%',
              'متوسط الشهر = متوسط كل القراءات المنشورة لذلك الشهر\nالفارق = (متوسط '+MONTHS_AR[hi-1]+' - متوسط '+MONTHS_AR[lo-1]+') ÷ متوسط '+MONTHS_AR[lo-1]+' × 100\n= ('+num(avgs[hi])+' - '+num(avgs[lo])+') ÷ '+num(avgs[lo])+' × 100 = '+ratio.toFixed(1)+'%'),
    assumption:L('Months with fewer than three published years are left out of the average and named in the coverage table, so the pattern is an average of real years, not a modelled curve.',
                 'الأشهر التي لها أقل من ثلاث سنوات منشورة تُستبعد من المتوسط وتُذكر في جدول التغطية، فالنمط متوسط سنوات حقيقية لا منحنى مُنمذج.'),
    conclusion:L(concEn,concAr),
    chart:keys.sort(function(a,b){return a-b;}).map(function(m3){return {ym:m3,v:avgs[m3]};})
  };
}

/* ---------- cross-country helpers ---------- */
function bestFor(iso,cm){ return pickSeries(iso,cm); }
function changeFor(iso,cm,months,field){
  var s=pickSeries(iso,cm); if(!s)return null;
  var L1=lastObs(s,field); if(!L1)return null;
  var V0=valAt(s,addMonths(L1.ym,-months),field); if(V0===null)return null;
  return {s:s, ch:pct(V0,L1.v), from:{ym:addMonths(L1.ym,-months),v:V0}, to:L1};
}
function countryRank(cm,months){
  var out=[];
  COUNTRIES.forEach(function(c){
    if(c.i==='IPS')return;
    var s=pickSeries(c.i,cm); if(!s)return;
    var field=hasReal(s)?'real':'local';
    var r=changeFor(c.i,cm,months,field);
    if(r)out.push({iso:c.i,s:s,ch:r.ch,field:field,to:r.to});
  });
  out.sort(function(a,b){return b.ch-a.ch;});
  return out;
}

function rankAnalysis(o){
  var rows=countryRank(o.cm,12);
  if(rows.length<4)return null;
  var eg=null;for(var i=0;i<rows.length;i++){if(rows[i].iso==='EGY'){eg=rows[i];break;}}
  var chs=rows.map(function(r){return r.ch;});
  var m=med(chs);
  var top=rows[0], bot=rows[rows.length-1];
  var cmEn=o.cm, cmAr=CM_AR[o.cm]||o.cm;
  var pos=eg?(rows.indexOf(eg)+1):null;
  var anyReal=rows.some(function(r){return r.field==='real';});
  var basisEn=anyReal?'real (deflated)':'nominal', basisAr=anyReal?'الحقيقي (المعدّل)':'الاسمي';
  var listEn=rows.slice(0,6).map(function(r){return C_BY[r.iso].en+' '+pctTxt(r.ch,0);}).join(', ');
  var listAr=rows.slice(0,6).map(function(r){return C_BY[r.iso].ar+' '+pctTxt(r.ch,0);}).join('، ');
  var egTxtEn=eg?('Egypt sits at rank '+pos+' of '+rows.length+' with '+pctTxt(eg.ch)+', against a median of '+pctTxt(m)+'.'):('Egypt does not publish this commodity in the source, so it has no rank.');
  var egTxtAr=eg?('تحتل مصر المرتبة '+pos+' من '+rows.length+' بنسبة '+pctTxt(eg.ch)+' مقابل وسيط '+pctTxt(m)+'.'):('مصر لا تنشر هذه السلعة في المصدر، فلا مرتبة لها.');
  var concEn,concAr;
  if(!eg){concEn='Egypt is outside this comparison because the source carries no series for this commodity. That absence is itself a finding: for this product, Egyptian policy cannot be read from GIEWS data and must come from CAPMAS directly.';
          concAr='مصر خارج هذه المقارنة لأن المصدر لا يحمل سلسلة لهذه السلعة. هذا الغياب نتيجة بحد ذاته: في هذا المنتج لا يمكن قراءة السياسة المصرية من بيانات GIEWS بل من الجهاز المركزي للتعبئة العامة والإحصاء مباشرة.';}
  else if(pos<=Math.ceil(rows.length/3)){concEn='Egypt is in the fastest-rising third of the countries that report this commodity, and the gap to the median ('+pctTxt(eg.ch-m)+') is larger than the median move itself. That is the signature of a domestic shock rather than a world-market one, since the same commodity moved far less elsewhere.';
          concAr='مصر في الثلث الأسرع ارتفاعًا بين الدول التي تنشر هذه السلعة، والفارق عن الوسيط ('+pctTxt(eg.ch-m)+') أكبر من حركة الوسيط نفسه. هذا توقيع صدمة محلية لا عالمية، لأن السلعة نفسها تحركت أقل بكثير في بلدان أخرى.';}
  else if(pos<=Math.ceil(rows.length*2/3)){concEn='Egypt sits in the middle of the pack: the change is close to the median ('+pctTxt(m)+'), so this looks like a common regional or world movement passing through, not a domestic event.';
          concAr='مصر في منتصف المجموعة: التغيّر قريب من الوسيط ('+pctTxt(m)+')، فالأمر يبدو حركة إقليمية أو عالمية مشتركة تمر عبر السوق لا حدثًا محليًا.';}
  else {concEn='Egypt is among the slowest-rising countries for this commodity, below the median of '+pctTxt(m)+'. When the same commodity rose faster in most neighbours, the domestic price is being held back by policy, subsidy or a strong local harvest.';
        concAr='مصر من أبطأ الدول ارتفاعًا في هذه السلعة، دون وسيط '+pctTxt(m)+'. وحين ترتفع السلعة نفسها أسرع في معظم الجيران، يكون السعر المحلي مكبوحًا بسياسة أو دعم أو حصاد محلي قوي.';}
  return {
    iso:'EGY', cm:o.cm, sec:o.sec, tag:'rank', field:anyReal?'real':'local', s:eg?eg.s:null,
    indicator:L('12-month change in the '+basisEn+' price of '+cmEn+', compared across the '+rows.length+' countries in this project that publish it (FAO GIEWS FPMA)',
                'التغيّر خلال 12 شهرًا في السعر '+basisAr+' لـ'+cmAr+'، مقارنًا بين '+rows.length+' دولة في هذا المشروع تنشرها (FAO GIEWS FPMA)'),
    year:(rows[0].to.ym?(ymY(addMonths(rows[0].to.ym,-12))+'-'+ymY(rows[0].to.ym)):''),
    title:L('Where Egypt stands on '+cmEn+': rank '+(pos||'—')+' of '+rows.length+' countries by 12-month '+basisEn+' change',
            'موقع مصر في '+cmAr+': المرتبة '+(pos||'—')+' من '+rows.length+' دولة حسب التغيّر '+basisAr+' خلال 12 شهرًا'),
    value:L(eg?pctTxt(eg.ch):'no Egyptian series',eg?pctTxt(eg.ch):'لا توجد سلسلة مصرية'),
    figure:eg?eg.ch:null, unitPct:true,
    formula:L('rank the 12-month change of every country that publishes '+cmEn+'\nEgypt = '+pctTxt(eg?eg.ch:0)+'\nmedian of all countries = '+pctTxt(m)+'\nhighest = '+top.iso+' '+pctTxt(top.ch)+' | lowest = '+bot.iso+' '+pctTxt(bot.ch)+'\ntop six: '+listEn,
              'ترتيب تغيّر 12 شهرًا لكل دولة تنشر '+cmAr+'\nمصر = '+pctTxt(eg?eg.ch:0)+'\nوسيط الدول = '+pctTxt(m)+'\nالأعلى = '+top.iso+' '+pctTxt(top.ch)+' | الأدنى = '+bot.iso+' '+pctTxt(bot.ch)+'\nأول ست دول: '+listAr),
    assumption:L('Each country is represented by its national-average series where one exists, otherwise by its longest market series, so market mix differs between countries. Real figures are used wherever the country has a deflated series; '+rows.filter(function(r){return r.field==='real';}).length+' of '+rows.length+' countries do.',
                 'كل دولة يمثلها متوسطها الوطني حيث وُجد، وإلا فأطول سلسلة سوقية لها، فمزيج الأسواق يختلف بين الدول. تُستخدم القيم الحقيقية حيث تتوفر سلسلة معدّلة، وهو متاح في '+rows.filter(function(r){return r.field==='real';}).length+' من '+rows.length+' دولة.'),
    conclusion:L(concEn,concAr), chart:null
  };
}

var BENCH={
 'Wheat (flour)':'Wheat (US No. 2, Hard Red Winter)',
 'Wheat':'Wheat (US No. 2, Hard Red Winter)',
 'Wheat (flour, white)':'Wheat (US No. 2, Hard Red Winter)',
 'Wheat (flour, imported)':'Wheat (US No. 2, Hard Red Winter)',
 'Wheat (imported)':'Wheat (US No. 2, Hard Red Winter)',
 'Wheat (white)':'Wheat (US No. 2, Hard Red Winter)',
 'Rice':'Rice (5% broken, long grain white, f.o.b., f.c.l.)',
 'Rice (imported)':'Rice (5% broken, long grain white, f.o.b., f.c.l.)',
 'Rice (Imported)':'Rice (5% broken, long grain white, f.o.b., f.c.l.)',
 'Rice (unpackaged)':'Rice (5% broken, long grain white, f.o.b., f.c.l.)',
 'Rice (packaged)':'Rice (5% broken, long grain white, f.o.b., f.c.l.)',
 'Rice (Egyptian, imported)':'Rice (5% broken, long grain white, f.o.b., f.c.l.)',
 'Rice (Non-Basmati, imported)':'Rice (5% broken, long grain white, f.o.b., f.c.l.)',
 'Rice (Basmati, White Indian)':'Rice (5% broken, long grain white, f.o.b., f.c.l.)',
 'Maize':'Maize (US No. 2, Yellow)',
 'Maize (white)':'Maize (US No. 2, Yellow)',
 'Maize (yellow)':'Maize (US No. 2, Yellow)',
 'Sorghum':'Sorghum (US No. 2, Yellow)',
 'Sorghum (red)':'Sorghum (US No. 2, Yellow)',
 'Palm oil':'Palm oil (Crude, c.i.f. Rotterdam)',
 'Vegetable oil':'Palm oil (Crude, c.i.f. Rotterdam)',
 'Vegetable Oil':'Palm oil (Crude, c.i.f. Rotterdam)',
 'Sunflower oil':'Sunflower oil (f.o.b. North West European Ports)'
};
function intlSeries(cm){
  var name=BENCH[cm]; if(!name)return null;
  var list=(BY_C['IPS']||[]).filter(function(s){return s.cm===name;});
  if(!list.length)return null;
  list.sort(function(a,b){return b.p.length-a.p.length;});
  return list[0];
}
function usdPerKg(s,ym){
  var v=valAt(s,ym,'usd'); if(v===null)return null;
  var cv=(s.cv===null||s.cv===undefined)?null:s.cv;
  if(cv===null)return null;
  return v*cv;
}
function benchmarkAnalysis(o){
  var s=pickSeries(o.iso,o.cm); if(!s)return null;
  var b=intlSeries(o.cm); if(!b)return null;
  var L1=lastObs(s,'usd'); if(!L1)return null;
  var ym=L1.ym;
  var d=usdPerKg(s,ym); if(d===null)return null;
  var bv=valAt(b,ym,'usd'); if(bv===null){ var bl=lastObs(b,'usd'); if(!bl)return null; ym=bl.ym; bv=bl.v; d=usdPerKg(s,ym); if(d===null)return null; }
  var bkg=bv*b.cv;
  var ratio=d/bkg;
  var cmEn=o.cm, cmAr=CM_AR[o.cm]||o.cm, cnEn=C_BY[o.iso].en, cnAr=C_BY[o.iso].ar;
  var concEn,concAr;
  if(ratio>=2.2){concEn='The domestic price is '+ratio.toFixed(1)+' times the world benchmark per kilogram. That gap is processing, transport, tariffs and retail margin, and it is where a policy lever sits: a fifth of it removed would matter more to households than any world-market swing.';
                 concAr='السعر المحلي يعادل '+ratio.toFixed(1)+' أضعاف المرجع العالمي للكيلوغرام. هذه الفجوة هي التصنيع والنقل والرسوم وهامش التجزئة، وهي موضع رافعة سياسة: خفض خُمسها يهم الأسر أكثر من أي تقلب في السوق العالمية.';}
  else if(ratio>=1.4){concEn='A domestic price '+ratio.toFixed(1)+' times the benchmark is a normal processing-and-distribution wedge for a milled or packaged staple.';
                      concAr='سعر محلي يعادل '+ratio.toFixed(1)+' أضعاف المرجع هامش تصنيع وتوزيع طبيعي لسلعة مطحونة أو معبأة.';}
  else if(ratio>=0.95){concEn='At '+ratio.toFixed(1)+' times the benchmark, the domestic price is close to import parity: there is little room for a subsidy to hide, and a world price rise will pass through almost fully.';
                       concAr='عند '+ratio.toFixed(1)+' أضعاف المرجع، السعر المحلي قريب من تكافؤ الاستيراد: لا مجال كبير لدعم مخفي، وارتفاع السعر العالمي سيمر بالكامل تقريبًا.';}
  else {concEn='The domestic price is below the world benchmark per kilogram ('+ratio.toFixed(1)+'x). Either the domestic product is a different grade, or the price is held down by subsidy or price control, which is a contingent liability the moment the policy changes.';
        concAr='السعر المحلي أدنى من المرجع العالمي للكيلوغرام ('+ratio.toFixed(1)+' مرة). إما أن المنتج المحلي بدرجة مختلفة، أو أن السعر مكبوح بدعم أو تسعير إداري، وهو التزام مشروط يظهر فور تغيّر السياسة.';}
  return {
    iso:o.iso, cm:o.cm, sec:o.sec, tag:'benchmark', s:s, field:'usd',
    indicator:L('Domestic US-dollar price per kg of '+cmEn+' in '+cnEn+' against the FAO international benchmark ('+b.cm+')','سعر الكيلوغرام بالدولار لـ'+cmAr+' في '+cnAr+' مقابل المرجع الدولي لمنظمة الأغذية والزراعة ('+b.cm+')'),
    year:String(ymY(ym)),
    title:L(cnEn+' pays '+ratio.toFixed(2)+' times the world benchmark for '+cmEn+' per kilogram ('+fmtMonth(ym,'en')+')','تدفع '+cnAr+' '+ratio.toFixed(2)+' ضعف المرجع العالمي في '+cmAr+' للكيلوغرام ('+fmtMonth(ym,'ar')+')'),
    value:L(ratio.toFixed(2)+'x the world benchmark ('+num(d,3)+' USD/kg vs '+num(bkg,3)+' USD/kg)',ratio.toFixed(2)+' ضعف المرجع العالمي ('+num(d,3)+' دولار/كغ مقابل '+num(bkg,3)+')'),
    figure:ratio, unitPct:false,
    formula:L('domestic USD per kg = price USD '+num(L1.v)+' × unit factor '+num(s.cv,4)+' = '+num(d,3)+'\nbenchmark USD per kg = '+num(bv,2)+' × '+num(b.cv,4)+' = '+num(bkg,3)+'\nratio = '+num(d,3)+' ÷ '+num(bkg,3)+' = '+ratio.toFixed(2),
              'السعر المحلي دولار/كغ = '+num(L1.v)+' × معامل الوحدة '+num(s.cv,4)+' = '+num(d,3)+'\nالمرجع دولار/كغ = '+num(bv,2)+' × '+num(b.cv,4)+' = '+num(bkg,3)+'\nالنسبة = '+num(d,3)+' ÷ '+num(bkg,3)+' = '+ratio.toFixed(2)),
    assumption:L('The benchmark is an export or c.i.f. price for a different grade of the same grain, so the ratio is an upper bound on the processing and distribution wedge, not a measure of retail markup alone. Only series whose unit converts to kilograms are compared.',
                 'المرجع سعر تصدير أو سيف لدرجة مختلفة من الحبوب نفسها، فالنسبة حد أعلى لهامش التصنيع والتوزيع لا قياس هامش تجزئة منفرد. تُقارن فقط السلاسل التي تُحوَّل وحدتها إلى كيلوغرام.'),
    conclusion:L(concEn,concAr), chart:null
  };
}

function spreadAnalysis(o){
  var list=(BY_C_CM[o.iso+'|'+o.cm]||[]).filter(function(s){return s.pt==='RETAIL';});
  if(list.length<2)return null;
  var field='local';
  var lastYm=0; list.forEach(function(s){var l=lastObs(s,field);if(l&&l.ym>lastYm)lastYm=l.ym;});
  var pts=[];
  list.forEach(function(s){
    for(var k=0;k<6;k++){ var ym=addMonths(lastYm,-k); var v=valAt(s,ym,field); if(v!==null){pts.push({s:s,ym:ym,v:v});break;} }
  });
  if(pts.length<2)return null;
  var ym=pts[0].ym;
  var same=pts.filter(function(p){return p.ym===ym;});
  if(same.length<2){ same=pts; }
  same.sort(function(a,b){return a.v-b.v;});
  var lo=same[0], hi=same[same.length-1];
  var ratio=hi.v/lo.v;
  var cmEn=o.cm, cmAr=CM_AR[o.cm]||o.cm, cnEn=C_BY[o.iso].en, cnAr=C_BY[o.iso].ar;
  var concEn,concAr;
  if(ratio>=1.5){concEn='The dearest market charges '+((ratio-1)*100).toFixed(0)+'% more than the cheapest for the same product in the same month. That spread is a transport and competition problem, not a supply problem: the food exists inside the country, it is just priced differently by location.';
                 concAr='أغلى سوق يتقاضى '+((ratio-1)*100).toFixed(0)+'% أكثر من الأرخص للسلعة نفسها في الشهر نفسه. هذا الفارق مشكلة نقل ومنافسة لا مشكلة إمداد: الغذاء موجود داخل البلد لكن تسعيره يختلف بحسب الموقع.';}
  else if(ratio>=1.2){concEn='A spread of '+((ratio-1)*100).toFixed(0)+'% across markets is the normal cost of moving a staple from the entry point to the last town, and it is stable enough to be treated as structure rather than noise.';
                      concAr='فارق '+((ratio-1)*100).toFixed(0)+'% بين الأسواق هو كلفة طبيعية لنقل الغذاء الأساسي من نقطة الدخول إلى أبعد بلدة، وهو مستقر بما يكفي لاعتباره بنية لا ضجيجًا.';}
  else {concEn='Markets are priced within '+((ratio-1)*100).toFixed(0)+'% of each other, which indicates an integrated market where arbitrage works; a shock in one market will reach the others quickly.';
        concAr='الأسعار في الأسواق متقاربة بفارق '+((ratio-1)*100).toFixed(0)+'%، ما يدل على سوق متكامل تعمل فيه المراجحة؛ أي صدمة في سوق ستنتقل سريعًا إلى البقية.';}
  return {
    iso:o.iso, cm:o.cm, sec:o.sec, tag:'spread', s:hi.s, field:'local',
    indicator:L('Retail price of '+cmEn+' by market in '+cnEn+', '+fmtMonth(ym,'en')+' ('+same.length+' markets, '+hi.s.src+')','سعر التجزئة لـ'+cmAr+' حسب السوق في '+cnAr+'، '+fmtMonth(ym,'ar')+' ('+same.length+' أسواق، '+hi.s.src+')'),
    year:String(ymY(ym)),
    title:L('Market spread for '+cmEn+' in '+cnEn+': '+hi.s.m+' is '+((ratio-1)*100).toFixed(0)+'% above '+lo.s.m,'فارق الأسواق لـ'+cmAr+' في '+cnAr+': '+hi.s.m+' أعلى بنسبة '+((ratio-1)*100).toFixed(0)+'% من '+lo.s.m),
    value:L(num(lo.v)+' to '+num(hi.v)+' '+hi.s.cur+' ('+ratio.toFixed(2)+'x)',num(lo.v)+' إلى '+num(hi.v)+' '+hi.s.cur+' ('+ratio.toFixed(2)+' ضعف)'),
    figure:(ratio-1)*100, unitPct:true,
    formula:L('highest market ÷ lowest market − 1 = '+num(hi.v)+' ÷ '+num(lo.v)+' − 1 = '+((ratio-1)*100).toFixed(1)+'%',
              'أعلى سوق ÷ أدنى سوق − 1 = '+num(hi.v)+' ÷ '+num(lo.v)+' − 1 = '+((ratio-1)*100).toFixed(1)+'%'),
    assumption:L('Only markets that published a price within six months of the latest month are compared, and the same month is used for all of them; markets with a different unit or grade are excluded because the source does not publish a conversion.',
                 'تُقارن فقط الأسواق التي نشرت سعرًا خلال ستة أشهر من آخر شهر، ويُستخدم الشهر نفسه لها جميعًا؛ وتُستبعد الأسواق ذات الوحدة أو الدرجة المختلفة لأن المصدر لا ينشر معامل تحويل.'),
    conclusion:L(concEn,concAr),
    chart:same.map(function(p){return {ym:p.ym,v:p.v};})
  };
}

function breadthAnalysis(o){
  var list=(BY_C[o.iso]||[]).filter(function(s){return s.p.length>=30;});
  var up=0,down=0,flat=0,used=0;
  var items=[];
  list.forEach(function(s){
    var field=hasReal(s)?'real':'local';
    var L1=lastObs(s,field); if(!L1)return;
    var v0=valAt(s,addMonths(L1.ym,-12),field); if(v0===null)return;
    var ch=pct(v0,L1.v); used++;
    if(ch>2)up++; else if(ch<-2)down++; else flat++;
    items.push({s:s,ch:ch});
  });
  if(used<5)return null;
  var share=up/used*100;
  var cnEn=C_BY[o.iso].en, cnAr=C_BY[o.iso].ar;
  items.sort(function(a,b){return b.ch-a.ch;});
  var top=items[0], bot=items[items.length-1];
  var concEn,concAr;
  if(share>=70){concEn=share.toFixed(0)+'% of the country\'s series rose in real terms: this is broad inflation in the food basket, not one bad product. When almost everything rises together, the cause is upstream (currency, fuel, distribution), and single-commodity interventions will not stop it.';
                concAr='ارتفعت '+share.toFixed(0)+'% من سلاسل البلد بالقيم الحقيقية: هذا تضخم واسع في سلة الغذاء لا منتج واحد سيئ. وحين ترتفع كل السلع تقريبًا معًا يكون السبب في المنبع (العملة والوقود والتوزيع)، ولا توقفه التدخلات أحادية السلعة.';}
  else if(share>=40){concEn='Just under half of the basket rose in real terms: mixed pressure, with the rises concentrated in specific products. That pattern is a supply or policy story about those products rather than a general inflation story.';
                     concAr='أقل من نصف السلة بقليل ارتفع بالقيم الحقيقية: ضغط مختلط تتركز الزيادات فيه في منتجات بعينها. هذا نمط يخص إمداد أو سياسة تلك المنتجات لا تضخمًا عامًا.';}
  else {concEn='Only '+share.toFixed(0)+'% of the basket rose in real terms, so the typical product got cheaper relative to the general price level. The headline number for any one commodity is then not representative of the basket.';
        concAr='ارتفعت '+share.toFixed(0)+'% فقط من السلة بالقيم الحقيقية، فالصنف النمطي أصبح أرخص قياسًا إلى المستوى العام. وحينها لا يمثل رقم أي سلعة منفردة السلة.';}
  return {
    iso:o.iso, cm:'', sec:o.sec, tag:'breadth', s:top.s, field:'real',
    indicator:L('Share of '+cnEn+'\'s food price series whose real price rose over 12 months ('+used+' series, FAO GIEWS FPMA)','حصة سلاسل أسعار الغذاء في '+cnAr+' التي ارتفع سعرها الحقيقي خلال 12 شهرًا ('+used+' سلسلة، FAO GIEWS FPMA)'),
    year:String(ymY(lastObs(top.s,hasReal(top.s)?'real':'local').ym)),
    title:L('Breadth of food inflation in '+cnEn+': '+up+' of '+used+' series rose in real terms ('+share.toFixed(0)+'%)','اتساع تضخم الغذاء في '+cnAr+': '+up+' من '+used+' سلسلة ارتفعت بالقيم الحقيقية ('+share.toFixed(0)+'%)'),
    value:L(up+' up, '+down+' down, '+flat+' flat of '+used,up+' صاعد، '+down+' هابط، '+flat+' مستقر من '+used),
    figure:share, unitPct:true,
    formula:L('rising share = series with 12-month real change > +2% ÷ series with a computable change × 100\n= '+up+' ÷ '+used+' × 100 = '+share.toFixed(1)+'%\nlargest rise: '+top.s.cm+' ('+top.s.m+') '+pctTxt(top.ch)+'\nlargest fall: '+bot.s.cm+' ('+bot.s.m+') '+pctTxt(bot.ch),
              'حصة الصاعد = السلاسل التي تغيّرها الحقيقي > +2% ÷ السلاسل القابلة للحساب × 100\n= '+up+' ÷ '+used+' × 100 = '+share.toFixed(1)+'%\nأكبر ارتفاع: '+top.s.cm+' ('+top.s.m+') '+pctTxt(top.ch)+'\nأكبر انخفاض: '+bot.s.cm+' ('+bot.s.m+') '+pctTxt(bot.ch)),
    assumption:L('A series counts as rising when its 12-month real change exceeds +2%, which absorbs rounding and small revisions. Series without a deflated value use their nominal change, and the mix is stated in the coverage table.',
                 'تُعدّ السلسلة صاعدة إذا تجاوز تغيّرها الحقيقي خلال 12 شهرًا +2%، وهو ما يستوعب التقريب والمراجعات الصغيرة. السلاسل التي لا قيمة معدّلة لها تستخدم تغيّرها الاسمي، والمزيج مذكور في جدول التغطية.'),
    conclusion:L(concEn,concAr), chart:null
  };
}

/* ---------- early warning ---------- */
var ALERT_HI=30, ALERT_MD=15;
function anomalyOf(s){
  var field=hasReal(s)?'real':'local';
  var L1=lastObs(s,field); if(!L1)return null;
  var m=ymM(L1.ym), vals=[];
  for(var y=ymY(L1.ym)-1;y>=ymY(L1.ym)-5;y--){var v=valAt(s,y*100+m,field);if(v!==null)vals.push(v);}
  if(vals.length<3)return null;
  var avg=mean(vals);
  if(!avg)return null;
  return {dev:pct(avg,L1.v), ym:L1.ym, v:L1.v, avg:avg, field:field, n:vals.length};
}
function ewScan(iso){
  var out=[];
  (BY_C[iso]||[]).forEach(function(s){
    var a=anomalyOf(s);
    if(a)out.push({s:s,a:a});
  });
  out.sort(function(x,y){return y.a.dev-x.a.dev;});
  return out;
}
function ewAnalysis(o){
  var scan=ewScan(o.iso);
  if(scan.length<4)return null;
  var hi=scan.filter(function(x){return x.a.dev>=ALERT_HI;});
  var md=scan.filter(function(x){return x.a.dev>=ALERT_MD&&x.a.dev<ALERT_HI;});
  var cnEn=C_BY[o.iso].en, cnAr=C_BY[o.iso].ar;
  var top=scan[0];
  var listEn=scan.slice(0,4).map(function(x){return x.s.cm+' ('+x.s.m+') '+pctTxt(x.a.dev,0);}).join(', ');
  var listAr=scan.slice(0,4).map(function(x){return x.s.cm+' ('+x.s.m+') '+pctTxt(x.a.dev,0);}).join('، ');
  var concEn,concAr;
  if(hi.length>=3){concEn=hi.length+' series are more than '+ALERT_HI+'% above their own seasonal norm at the same time. Simultaneous breaches across different products are the condition GIEWS treats as a country-level food price alert: it points to a common cause (currency, fuel, conflict or a failed harvest), not to one market.';
                   concAr=hi.length+' سلسلة تتجاوز معدلها الموسمي بأكثر من '+ALERT_HI+'% في الوقت نفسه. التجاوزات المتزامنة في منتجات مختلفة هي الحالة التي يعاملها نظام GIEWS كإنذار على مستوى البلد: تشير إلى سبب مشترك (العملة أو الوقود أو النزاع أو حصاد فاشل) لا إلى سوق واحدة.';}
  else if(hi.length+md.length>=3){concEn=hi.length+' high and '+md.length+' medium alerts: pressure is concentrated but not general. The named products are where a policy response would land first.';
                                  concAr=hi.length+' إنذارًا مرتفعًا و'+md.length+' متوسطًا: الضغط مركّز لا عام. المنتجات المذكورة هي حيث ستصل الاستجابة السياسية أولًا.';}
  else if(md.length>=1){concEn='Only isolated medium alerts: the country\'s food prices are near their own seasonal norms, the quiet state this indicator is designed to distinguish from a shock.';
                        concAr='إنذارات متوسطة معزولة فقط: أسعار الغذاء قريبة من معدلاتها الموسمية، وهي الحالة الهادئة التي صُمم المؤشر لتمييزها عن الصدمة.';}
  else {concEn='No series in this country is above its seasonal norm by more than '+ALERT_MD+'%. On this rule there is no food price alert in '+cnEn+' at the latest published month.';
        concAr='لا سلسلة في هذا البلد تتجاوز معدلها الموسمي بأكثر من '+ALERT_MD+'%. وفق هذه القاعدة لا يوجد إنذار أسعار غذاء في '+cnAr+' في آخر شهر منشور.';}
  return {
    iso:o.iso, cm:'', sec:o.sec, tag:'ew', s:top.s, field:top.a.field,
    indicator:L('Early-warning count for '+cnEn+': series at or above +'+ALERT_MD+'% and +'+ALERT_HI+'% of their 5-year same-month real average ('+scan.length+' series screened)',
                'عدد إنذارات '+cnAr+': السلاسل عند أو فوق +'+ALERT_MD+'% و+'+ALERT_HI+'% من متوسط الشهر نفسه في خمس سنوات بالقيم الحقيقية (فُحصت '+scan.length+' سلسلة)'),
    year:String(ymY(top.a.ym)),
    title:L('Early warning for '+cnEn+': '+hi.length+' high and '+md.length+' medium alerts in '+fmtMonth(top.a.ym,'en'),'الإنذار المبكر في '+cnAr+': '+hi.length+' مرتفع و'+md.length+' متوسط في '+fmtMonth(top.a.ym,'ar')),
    value:L(hi.length+' high ÷ '+md.length+' medium of '+scan.length,hi.length+' مرتفع ÷ '+md.length+' متوسط من '+scan.length),
    figure:hi.length, unitPct:false,
    formula:L('alert level = (P ÷ mean of same calendar month in previous 5 years − 1) × 100\nhigh if >= '+ALERT_HI+'%, medium if >= '+ALERT_MD+'%\nhighest anomalies: '+listEn+'\ncounts: high '+hi.length+', medium '+md.length+', none '+(scan.length-hi.length-md.length),
              'مستوى الإنذار = (السعر ÷ متوسط الشهر نفسه في الأعوام الخمسة السابقة − 1) × 100\nمرتفع إذا ≥ '+ALERT_HI+'%، متوسط إذا ≥ '+ALERT_MD+'%\nأعلى الشذوذات: '+listAr+'\nالعد: مرتفع '+hi.length+'، متوسط '+md.length+'، بلا إنذار '+(scan.length-hi.length-md.length)),
    assumption:L('This is this project\'s own rule, applied uniformly to every series, not an official FAO alert. FAO publishes its own analysis in GIEWS Country Briefs. A series needs at least three of the five previous years to be screened at all.',
                 'هذه قاعدة خاصة بهذا المشروع تُطبَّق بشكل موحد على كل سلسلة وليست إنذارًا رسميًا من المنظمة. المنظمة تنشر تحليلها في تقارير GIEWS القطرية. وتحتاج السلسلة إلى ثلاث سنوات على الأقل من الخمس السابقة لتُفحص أصلًا.'),
    conclusion:L(concEn,concAr), chart:null
  };
}

/* ---------- data quality analyses ---------- */
function dqZero(){
  var s=null; (BY_C['IPS']||[]).forEach(function(x){if(x.cm==='Rice (25% broken)'&&x.m==='India')s=x;});
  if(!s)return null;
  var idx=null; for(var i=0;i<s.p.length;i++){if(s.p[i][0]===202404){idx=i;break;}}
  if(idx===null||idx===0)return null;
  var prev=s.p[idx-1], next=s.p[idx+1];
  return {
    iso:'IPS', cm:s.cm, sec:'dq', tag:'dq', s:s, field:'local',
    indicator:L('Published zero in the FAO series "Rice (25% broken)", India, April 2024 (FAO GIEWS FPMA series '+s.u.slice(0,8)+')',
                'صفر منشور في سلسلة "أرز (25% مكسور)" الهند أبريل 2024 (سلسلة FAO GIEWS FPMA '+s.u.slice(0,8)+')'),
    year:'2024',
    title:L('A published price of zero between 467 and 477 USD per tonne: impossible, so it is treated as a gap','سعر منشور صفر بين 467 و477 دولارًا للطن: مستحيل، فيُعامَل كفجوة'),
    value:L('0.00 USD/tonne published for April 2024 (0.0)','0.00 دولار/طن منشور لأبريل 2024 (0.0)'),
    figure:0, unitPct:false,
    formula:L('values around the point:\n'+fmtMonth(prev[0],'en')+' = '+num(prev[1])+' USD/t\nApril 2024 = 0.00 USD/t\n'+fmtMonth(next[0],'en')+' = '+num(next[1])+' USD/t\nrule: if P = 0 and the months either side are > 0, treat P as missing',
              'القيم حول النقطة:\n'+fmtMonth(prev[0],'ar')+' = '+num(prev[1])+' دولار/طن\nأبريل 2024 = 0.00 دولار/طن\n'+fmtMonth(next[0],'ar')+' = '+num(next[1])+' دولار/طن\nالقاعدة: إذا كان السعر صفرًا والشهران المحيطان موجبين، يُعامَل السعر كقيمة غائبة'),
    assumption:L('A price of exactly zero cannot be a market price for a traded commodity, and the same series is missing May to September 2024, which supports the reading that April is an entry error rather than a collapse to zero.',
                 'السعر الصفري تمامًا لا يمكن أن يكون سعر سوق لسلعة متداولة، والسلسلة نفسها يغيب عنها مايو إلى سبتمبر 2024، ما يدعم قراءة أن أبريل خطأ إدخال لا انهيار إلى الصفر.'),
    conclusion:L('Left in, this zero would have produced a -100% monthly change and a -100% annual change for Indian rice and would have dragged every average it entered. Removing it keeps the series honest: the real change over that window has to be read from the months either side of the hole, which is what this project does. The source also publishes nothing at all for May to September 2024 in this series.',
                'لو بقي هذا الصفر لأنتج تغيّرًا شهريًا -100% وتغيّرًا سنويًا -100% للأرز الهندي، ولجرّ كل متوسط يدخل فيه. استبعاده يحفظ أمانة السلسلة: التغيّر الحقيقي في تلك الفترة يُقرأ من الشهرين المحيطين بالفجوة، وهو ما يفعله هذا المشروع. كما أن المصدر لا ينشر شيئًا لشهور مايو إلى سبتمبر 2024 في هذه السلسلة.'),
    chart:null
  };
}
function dqConv(){
  var s=null;
  (BY_C['LBN']||[]).forEach(function(x){if(x.un==='900 gms'&&x.cm==='Rice (Egyptian, imported)'&&!s)s=x;});
  if(!s)return null;
  var L1=lastObs(s,'usd'); if(!L1)return null;
  var wrong=L1.v*(s.cv0||0), right=L1.v*(s.cv||0);
  return {
    iso:'LBN', cm:s.cm, sec:'dq', tag:'dq', s:s, field:'usd',
    indicator:L('Unit conversion for Lebanese series priced per 900 g package (FAO GIEWS FPMA metadata field conversion_factor)','معامل تحويل الوحدة للسلاسل اللبنانية المسعّرة بعبوة 900 غرام (حقل conversion_factor في بيانات FAO GIEWS FPMA)'),
    year:String(ymY(L1.ym)),
    title:L('A wrong unit factor understated the per-kilogram price of 24 Lebanese series by about 19%','معامل وحدة خاطئ خفض سعر الكيلوغرام في 24 سلسلة لبنانية بنحو 19%'),
    value:L('19.0% understatement (factor 0.9 where the unit implies 1.111)','نقص 19.0% (معامل 0.9 بينما الوحدة تعني 1.111)'),
    figure:19, unitPct:true,
    formula:L('price per kg = USD price × conversion factor\nwith the published factor: '+num(L1.v,3)+' × 0.9 = '+num(wrong,3)+' USD/kg\nwith the factor implied by the unit label: '+num(L1.v,3)+' × 1.1111 = '+num(right,3)+' USD/kg\nunderstatement = 1 - 0.9/1.1111 = 19.0%',
              'سعر الكيلوغرام = السعر بالدولار × معامل التحويل\nبالمعامل المنشور: '+num(L1.v,3)+' × 0.9 = '+num(wrong,3)+' دولار/كغ\nبالمعامل الذي تفرضه وحدة القياس: '+num(L1.v,3)+' × 1.1111 = '+num(right,3)+' دولار/كغ\nنسبة النقص = 1 - 0.9/1.1111 = 19.0%'),
    assumption:L('A 900-gram package is 0.9 kg, so the price per kilogram is the package price divided by 0.9, which equals the package price multiplied by 1.1111. Saudi series for the same "900 gms" unit carry 1.111 in the source, which confirms the intended convention.',
                 'عبوة 900 غرام تساوي 0.9 كغ، فسعر الكيلوغرام هو سعر العبوة مقسومًا على 0.9، أي مضروبًا في 1.1111. والسلاسل السعودية للوحدة نفسها "900 gms" تحمل 1.111 في المصدر، ما يؤكد العُرف المقصود.'),
    conclusion:L('This project recomputes the factor from the unit label instead of trusting the metadata field and lists all 25 affected series in the method screen. Left uncorrected, every comparison per kilogram would have made Lebanese rice and flour look about a fifth cheaper than it is, exactly the kind of quiet error that changes a ranking without anyone noticing.',
                'يعيد هذا المشروع حساب المعامل من وحدة القياس بدل الثقة في حقل البيانات الوصفية، ويسرد السلاسل الخمس والعشرين المتأثرة في شاشة المنهجية. ولو بقي الخطأ لبدت الأرز والدقيق اللبناني أرخص بنحو الخُمس في كل مقارنة للكيلوغرام، وهو بالضبط نوع الخطأ الصامت الذي يغيّر ترتيبًا دون أن يلاحظه أحد.'),
    chart:null
  };
}
function dqGaps(){
  var tot=0,withGaps=0,allSeries=SERIES.filter(function(s){return s.c!=='IPS';});
  allSeries.forEach(function(s){var g=gaps(s);tot+=g.count;if(g.count>0)withGaps++;});
  var p=withGaps/allSeries.length*100;
  return {
    iso:'', cm:'', sec:'dq', tag:'dq', s:null, field:'local',
    indicator:L('Month coverage of all '+allSeries.length+' domestic series in this snapshot','تغطية الأشهر في '+allSeries.length+' سلسلة محلية في هذه اللقطة'),
    year:(String(ymY(DATA.meta.earliest_month))+'-'+String(ymY(DATA.meta.latest_month))),
    title:L(withGaps+' of '+allSeries.length+' series have at least one missing month ('+tot.toLocaleString('en')+' months missing in total)','يوجد في '+withGaps+' من '+allSeries.length+' سلسلة شهر غائب واحد على الأقل ('+tot.toLocaleString('en')+' شهرًا غائبًا إجمالًا)'),
    value:L(tot.toLocaleString('en')+' missing months',tot.toLocaleString('en')+' شهرًا غائبًا'),
    figure:p, unitPct:true,
    formula:L('missing months = span(first,last) − published months, summed over series\nseries with a gap = '+withGaps+' ÷ '+allSeries.length+' = '+p.toFixed(1)+'%\ntotal missing = '+tot.toLocaleString('en')+' months',
              'الأشهر الغائبة = المدى من أول شهر إلى آخره - الأشهر المنشورة، مجموعًا على السلاسل\nسلاسل بها فجوة = '+withGaps+' ÷ '+allSeries.length+' = '+p.toFixed(1)+'%\nإجمالي الغائب = '+tot.toLocaleString('en')+' شهرًا'),
    assumption:L('A gap is counted only inside a series\' own first and last published month; months before a series starts are outside its coverage, not gaps.',
                 'تُحتسب الفجوة فقط داخل أول شهر وآخر شهر منشور في السلسلة نفسها؛ الأشهر قبل بداية السلسلة خارج تغطيتها وليست فجوات.'),
    conclusion:L('Gaps are unevenly distributed: the long Yemen, Sudan, Chad and Somalia series are dense, while several Lebanese and Jordanian series stop and restart. Every figure here that would need a missing month is reported as a gap instead of being estimated, so a comparison that cannot be made shows up as a hole rather than hiding behind a smooth line.',
                'الفجوات موزعة بشكل غير متساوٍ: سلاسل اليمن والسودان وتشاد والصومال الطويلة كثيفة، بينما تتوقف سلاسل لبنانية وأردنية ثم تعود. كل رقم هنا يحتاج شهرًا غائبًا يُعرض كفجوة بدل تقديره، فالمقارنة غير الممكنة تظهر كثغرة لا خلف خط أملس.'),
    chart:null
  };
}
function dqNoReal(){
  var list=['Somalia','Syrian Arab Republic','Yemen'];
  var rows=[];
  list.forEach(function(n){
    var ss=SERIES.filter(function(s){return C_BY[s.c]&&C_BY[s.c].en===n;});
    var pts=0,real=0;
    ss.forEach(function(s){s.p.forEach(function(r){pts++;if(r[2]!==null&&r[2]!==undefined)real++;});});
    rows.push({n:n,iso:ss.length?ss[0].c:'',series:ss.length,pts:pts,real:real});
  });
  var totPts=0;rows.forEach(function(r){totPts+=r.pts;});
  return {
    iso:'', cm:'', sec:'dq', tag:'dq', s:null, field:'local',
    indicator:L('Availability of deflated (real) prices by country in the FAO GIEWS FPMA extract','توفر الأسعار المعدّلة (الحقيقية) حسب البلد في مستخلص FAO GIEWS FPMA'),
    year:'2026',
    title:L('Three countries have no deflated prices at all: Somalia, Syria and Yemen ('+totPts.toLocaleString('en')+' price points)','ثلاث دول بلا أسعار معدّلة إطلاقًا: الصومال وسوريا واليمن ('+totPts.toLocaleString('en')+' نقطة سعرية)'),
    value:L('0 deflated points in 3 countries','صفر نقطة معدّلة في 3 دول'),
    figure:0, unitPct:false,
    formula:L('deflated points ÷ total points\n'+rows.map(function(r){return r.n+': '+r.real+' ÷ '+r.pts;}).join('\n'),
              'النقاط المعدّلة ÷ إجمالي النقاط\n'+rows.map(function(r){return r.n+': '+r.real+' ÷ '+r.pts;}).join('\n')),
    assumption:L('The absence is in the source, not in this extract: the API returns price_value_real as null for every point of these three countries because the CPI series needed to deflate them is not in the dataset.',
                 'الغياب في المصدر لا في هذا المستخلص: تعيد الواجهة price_value_real بقيمة null لكل نقطة في هذه البلدان الثلاثة لأن سلسلة أسعار المستهلك اللازمة للتعديل غير موجودة في مجموعة البيانات.'),
    conclusion:L('For these three countries every analysis here uses nominal and US-dollar prices, and each card states its basis. It matters: in Yemen and Syria the currency moved so far that a nominal chart and a dollar chart tell opposite stories, and a real-terms statement cannot be made from this source at all.',
                'في هذه البلدان الثلاثة تستخدم كل التحليلات هنا الأسعار الاسمية وأسعار الدولار، وتذكر كل بطاقة أساسها. وهذا مهم: في اليمن وسوريا تحركت العملة إلى حد أن مخطط السعر الاسمي ومخطط الدولار يرويان قصتين متعاكستين، ولا يمكن إصدار حكم بالقيم الحقيقية من هذا المصدر إطلاقًا.'),
    chart:null
  };
}
function dqSticky(){
  var list=[];var n=0;
  SERIES.forEach(function(s){
    if(s.c==='IPS')return;
    var run=1,best=0;
    for(var i=1;i<s.p.length;i++){
      if(s.p[i][1]!==null&&s.p[i][1]===s.p[i-1][1]){run++;if(run>best)best=run;}else run=1;
    }
    if(best>=18){n++;if(list.length<5)list.push({s:s,run:best});}
  });
  return {
    iso:'', cm:'', sec:'dq', tag:'dq', s:null, field:'local',
    indicator:L('Series that repeat exactly the same price for 18 months or more (a sign of an administered or carried-forward price)','السلاسل التي تكرر السعر نفسه تمامًا 18 شهرًا أو أكثر (علامة على سعر إداري أو مُدوَّر)'),
    year:'2015-2026',
    title:L(n+' series hold one price unchanged for 18 months or more','عدد السلاسل التي تحتفظ بسعر واحد دون تغيير 18 شهرًا أو أكثر: '+n),
    value:L(n+' series',n+' سلسلة'),
    figure:n, unitPct:false,
    formula:L('longest run of consecutive identical monthly prices >= 18\ncount = '+n+'\nexamples: '+list.map(function(x){return x.s.cm+' ('+C_BY[x.s.c].en+', '+x.s.m+') '+x.run+' months';}).join('; '),
              'أطول تتابع لأسعار شهرية متطابقة ≥ 18\nالعدد = '+n+'\nأمثلة: '+list.map(function(x){return x.s.cm+' ('+C_BY[x.s.c].ar+'، '+x.s.m+') '+x.run+' شهرًا';}).join('؛ ')),
    assumption:L('A flat run is not treated as an error: it is what a fixed or subsidised retail price looks like in a monthly series. It does affect volatility and seasonality statistics, which is why those analyses state how many observations they used.',
                 'التتابع المسطح لا يُعامَل كخطأ: هذا شكل السعر الثابت أو المدعوم في سلسلة شهرية. لكنه يؤثر في إحصاءات التقلب والموسمية، ولهذا تُعلن تلك التحليلات عدد المشاهدات المستخدمة.'),
    conclusion:L('Where a price is fixed for years, month-on-month and volatility numbers measure the policy, not the market. This project keeps those series in the comparisons but states the basis, so an administered price is not read as a competitive one.',
                'حيث يُثبَّت السعر سنوات، فإن أرقام التغيّر الشهري والتقلب تقيس السياسة لا السوق. يُبقي هذا المشروع تلك السلاسل في المقارنات لكنه يبيّن الأساس، حتى لا يُقرأ سعر إداري كسعر تنافسي.'),
    chart:null
  };
}
function dqMeta(){
  var q=(DATA.quality&&DATA.quality.checks)?DATA.quality.checks[2]:null;
  if(!q)return null;
  var n=q.count;
  return {
    iso:'', cm:'', sec:'dq', tag:'dq', s:null, field:'local',
    indicator:L('Series whose metadata start or end date disagrees with the datapoints actually returned','السلاسل التي يخالف فيها تاريخ البداية أو النهاية في البيانات الوصفية النقاط المُعادة فعليًا'),
    year:'2026',
    title:L(n+' series carry metadata dates that do not match their own datapoints','عدد السلاسل التي تحمل تواريخ وصفية لا تطابق نقاطها: '+n),
    value:L(n+' series',n+' سلسلة'),
    figure:n, unitPct:false,
    formula:L('metadata period start/end vs first/last returned datapoint\nmismatches = '+n+'\nexample: South Africa, Randfontein wheat - metadata starts 2007-01, data starts 2000-01',
              'بداية ونهاية الفترة في البيانات الوصفية مقابل أول وآخر نقطة مُعادة\nالاختلافات = '+n+'\nمثال: جنوب أفريقيا، راندفونتين، القمح - البيانات الوصفية تبدأ 2007-01 والبيانات تبدأ 2000-01'),
    assumption:L('Where the two disagree this project follows the datapoints, because those are the prices actually published, and records the disagreement here rather than silently choosing one.',
                 'عند الاختلاف يتبع هذا المشروع النقاط نفسها لأنها الأسعار المنشورة فعلًا، ويسجل الاختلاف هنا بدل أن يختار أحدهما بصمت.'),
    conclusion:L('The practical effect is small but real: a coverage table built from the metadata would lose up to seven years of history for these series. Building coverage from the datapoints keeps the earliest published price usable.',
                'الأثر العملي صغير لكنه حقيقي: جدول تغطية مبني على البيانات الوصفية سيفقد حتى سبع سنوات من تاريخ هذه السلاسل. وبناء التغطية من النقاط نفسها يحفظ أقدم سعر منشور قابلًا للاستخدام.'),
    chart:null
  };
}

/* ---------- sections and plan ---------- */
var SECTIONS=[
 {id:'egypt', n:1, t:L('Egypt first','مصر أولًا'),
  intro:L('Egypt is the anchor of this project. The source carries 16 national-average retail series for Egypt from CAPMAS, monthly, each with a deflated series. Every Egyptian analysis below states its basis and its years, and Egyptian series are compared with neighbours later in the document.',
          'مصر هي مرتكز هذا المشروع. يحمل المصدر 16 سلسلة تجزئة بمتوسط وطني لمصر من الجهاز المركزي للتعبئة العامة والإحصاء، شهرية، ولكل منها سلسلة معدّلة. كل تحليل مصري أدناه يذكر أساسه وأعوامه، وتُقارن السلاسل المصرية بالجيران لاحقًا في هذا المستند.')},
 {id:'gulf', n:2, t:L('Gulf and Mashreq','الخليج والمشرق'),
  intro:L('Saudi Arabia, Jordan, Lebanon, Syria, Iraq, Palestine and Yemen: import-dependent markets where the exchange rate and the import bill, not the harvest, set the price.',
          'السعودية والأردن ولبنان وسوريا والعراق وفلسطين واليمن: أسواق معتمدة على الاستيراد يحدد سعرها سعر الصرف وفاتورة الاستيراد لا الحصاد.')},
 {id:'na', n:3, t:L('North Africa and the Sahel','شمال أفريقيا والساحل'),
  intro:L('Libya, Tunisia, Algeria, Chad and Mauritania: a band where subsidised bread sits next to unsubsidised coarse grain, and the two move for completely different reasons.',
          'ليبيا وتونس والجزائر وتشاد وموريتانيا: نطاق يجاور فيه الخبز المدعوم الحبوب الخشنة غير المدعومة، ويتحركان لسببين مختلفين تمامًا.')},
 {id:'horn', n:4, t:L('Nile valley and the Horn','وادي النيل والقرن'),
  intro:L('Sudan, South Sudan, Ethiopia, Djibouti, Somalia and Kenya. Here the source has its longest and densest series, and here a market price is most often the only timely indicator that exists.',
          'السودان وجنوب السودان وإثيوبيا وجيبوتي والصومال وكينيا. هنا توجد أطول سلاسل المصدر وأكثفها، وهنا يكون سعر السوق في أغلب الأحيان المؤشر الوحيد المتاح في حينه.')},
 {id:'wide', n:5, t:L('Türkiye and South Africa','تركيا وجنوب أفريقيا'),
  intro:L('Two large producers with very different price regimes: Türkiye with a long inflation record and administered bread, South Africa with a traded maize market and a market-determined rand.',
          'منتجان كبيران بنظامين سعريين مختلفين جدًا: تركيا بسجل تضخم طويل وخبز مُدار، وجنوب أفريقيا بسوق ذرة متداولة وراند يحدده السوق.')},
 {id:'cross', n:6, t:L('Across countries and against world benchmarks','عبر البلدان ومقابل المراجع العالمية'),
  intro:L('The same product in many countries at the same moment, and the domestic dollar price set against the world benchmark FAO publishes alongside the domestic data.',
          'المنتج نفسه في بلدان عديدة في اللحظة نفسها، والسعر المحلي بالدولار مقابل المرجع العالمي الذي تنشره المنظمة إلى جانب البيانات المحلية.')},
 {id:'ew', n:7, t:L('Early warning','الإنذار المبكر'),
  intro:L('The early-warning indicator this project computes: how far each series sits from its own seasonal norm, counted per country, with the rule stated so it can be checked or replaced.',
          'مؤشر الإنذار المبكر الذي يحسبه هذا المشروع: مقدار بعد كل سلسلة عن معدلها الموسمي، معدودًا لكل بلد، مع إعلان القاعدة حتى يمكن التحقق منها أو استبدالها.')},
 {id:'dq', n:8, t:L('What the data itself shows','ما تقوله البيانات عن نفسها'),
  intro:L('Errors, gaps and conventions found while building this project, each with the number and the fix. These are findings about the source, not footnotes.',
          'أخطاء وفجوات وأعراف ظهرت أثناء بناء هذا المشروع، كل منها برقمه وإصلاحه. هذه نتائج عن المصدر لا حواشٍ.')}
];
var SEC_BY={}; SECTIONS.forEach(function(s){SEC_BY[s.id]=s;});

function fieldFor(s){return hasReal(s)?'real':'local';}

var ANALYSES=[];
function push(a,sec){ if(!a)return; a.sec=sec; a.n=ANALYSES.length+1; ANALYSES.push(a); }

function buildAnalyses(){
  ANALYSES=[];
  var EGY=['Wheat (flour)','Wheat','Rice (unpackaged)','Rice (packaged)','Sugar','Onions','Potatoes','Beef meat'];
  EGY.forEach(function(cm){
    var s=pickSeries('EGY',cm); if(!s)return;
    var f=fieldFor(s);
    push(changeAnalysis({s:s,field:f,months:12,sec:'egypt'}),'egypt');
    push(changeAnalysis({s:s,field:f,months:60,sec:'egypt'}),'egypt');
    push(anomalyAnalysis({s:s,sec:'egypt'}),'egypt');
  });
  var wf=pickSeries('EGY','Wheat (flour)');
  if(wf){
    push(fxAnalysis({s:wf,sec:'egypt'}),'egypt');
    push(volatilityAnalysis({s:wf,sec:'egypt'}),'egypt');
    push(gapAnalysis({s:wf,sec:'egypt'}),'egypt');
  }
  var ru=pickSeries('EGY','Rice (unpackaged)'); if(ru)push(fxAnalysis({s:ru,sec:'egypt'}),'egypt');
  var tom=pickSeries('EGY','Tomatoes'); if(tom)push(seasonalityAnalysis({s:tom,sec:'egypt'}),'egypt');
  var beef=pickSeries('EGY','Beef meat'); if(beef){push(peakAnalysis({s:beef,sec:'egypt'}),'egypt');push(volatilityAnalysis({s:beef,sec:'egypt'}),'egypt');}
  var tomo=pickSeries('EGY','Tomatoes'); if(tomo)push(anomalyAnalysis({s:tomo,sec:'egypt'}),'egypt');

  var GULF=[['SAU',['Wheat (flour, white)','Rice (Basmati, White Indian)','Sugar','Chicken meat (fresh)']],
            ['JOR',['Wheat (flour)','Rice (Imported)','Bread (Pita)']],
            ['LBN',['Wheat (flour)','Rice (Egyptian, imported)']],
            ['SYR',['Wheat (flour, imported)','Bread (bakery)']],
            ['IRQ',['Wheat (flour)','Rice']],
            ['PSE',['Wheat (flour, imported)']],
            ['YEM',['Wheat (flour, imported)','Sorghum']]];
  GULF.forEach(function(g){
    g[1].forEach(function(cm){
      var s=pickSeries(g[0],cm); if(!s)return;
      push(changeAnalysis({s:s,field:fieldFor(s),months:12,sec:'gulf'}),'gulf');
      push(anomalyAnalysis({s:s,sec:'gulf'}),'gulf');
    });
  });
  var NA=[['LBY',['Wheat (flour)','Rice']],['TUN',['Semolina']],['DZA',['Bread']],
          ['TCD',['Millet','Sorghum (red)']],['MRT',['Rice (imported)']]];
  NA.forEach(function(g){g[1].forEach(function(cm){
    var s=pickSeries(g[0],cm); if(!s)return;
    push(changeAnalysis({s:s,field:fieldFor(s),months:12,sec:'na'}),'na');
    push(anomalyAnalysis({s:s,sec:'na'}),'na');
  });});
  var HORN=[['SDN',['Sorghum','Millet']],['ETH',['Wheat (white)','Teff (mixed)']],
            ['KEN',['Maize (white)']],['SOM',['Sorghum (red)']],
            ['DJI',['Wheat (flour)']],['SSD',['Sorghum (white, imported)']]];
  HORN.forEach(function(g){g[1].forEach(function(cm){
    var s=pickSeries(g[0],cm); if(!s)return;
    push(changeAnalysis({s:s,field:fieldFor(s),months:12,sec:'horn'}),'horn');
    push(anomalyAnalysis({s:s,sec:'horn'}),'horn');
  });});
  var WIDE=[['TUR',['Wheat (flour)','Rice','Potatoes']],['ZAF',['Maize (white)','Bread (white)']]];
  WIDE.forEach(function(g){g[1].forEach(function(cm){
    var s=pickSeries(g[0],cm); if(!s)return;
    push(changeAnalysis({s:s,field:fieldFor(s),months:12,sec:'wide'}),'wide');
    push(anomalyAnalysis({s:s,sec:'wide'}),'wide');
  });});
  var zafb=pickSeries('ZAF','Bread (white)'); if(zafb)push(volatilityAnalysis({s:zafb,sec:'wide'}),'wide');

  ['Wheat (flour)','Rice','Maize','Sugar'].forEach(function(cm){
    push(rankAnalysis({cm:cm,sec:'cross'}),'cross');
  });
  push(benchmarkAnalysis({iso:'EGY',cm:'Wheat (flour)',sec:'cross'}),'cross');
  push(benchmarkAnalysis({iso:'EGY',cm:'Rice (unpackaged)',sec:'cross'}),'cross');
  push(benchmarkAnalysis({iso:'JOR',cm:'Wheat (flour)',sec:'cross'}),'cross');
  push(benchmarkAnalysis({iso:'SAU',cm:'Rice (Basmati, White Indian)',sec:'cross'}),'cross');
  push(benchmarkAnalysis({iso:'ZAF',cm:'Maize (white)',sec:'cross'}),'cross');
  push(spreadAnalysis({iso:'JOR',cm:'Wheat (flour)',sec:'cross'}),'cross');
  push(spreadAnalysis({iso:'LBN',cm:'Rice (Egyptian, imported)',sec:'cross'}),'cross');
  push(spreadAnalysis({iso:'YEM',cm:'Wheat (flour, imported)',sec:'cross'}),'cross');
  ['EGY','SDN','YEM','JOR'].forEach(function(iso){push(breadthAnalysis({iso:iso,sec:'cross'}),'cross');});

  ['EGY','SDN','YEM','LBN','JOR','ZAF','KEN','ETH'].forEach(function(iso){push(ewAnalysis({iso:iso,sec:'ew'}),'ew');});

  push(dqZero(),'dq'); push(dqConv(),'dq'); push(dqGaps(),'dq');
  push(dqNoReal(),'dq'); push(dqSticky(),'dq'); push(dqMeta(),'dq'); push(dqFx(),'dq');
  return ANALYSES;
}

function dqFx(){
  /* FAO converts local prices at one exchange rate per month. In a multi-rate country that rate can be far from the market rate.
     Find the series whose implied rate is most constant while its local price moves most. */
  var best=null;
  SERIES.forEach(function(s){
    if(s.c==='IPS'||!s.cur||s.cur==='USD')return;
    var rows=s.p.filter(function(r){return r[1]!==null&&r[3]!==null&&r[3]>0;});
    if(rows.length<36)return;
    var fx=rows.map(function(r){return r[1]/r[3];});
    var m=mean(fx), d=sd(fx);
    if(!m||!d)return;
    var cv=d/m*100;
    var first=rows[0][1], last=rows[rows.length-1][1];
    var localMove=Math.abs(last/first-1)*100;
    if(localMove<100||cv>1)return;
    var score=localMove/(cv+0.01);
    if(!best||score>best.score)best={s:s,cv:cv,localMove:localMove,fx:m,score:score,rows:rows};
  });
  if(!best||best.cv>1||best.localMove<100)return null;
  var s=best.s;
  var lastRow=best.rows[best.rows.length-1];
  var cmEn=s.cm, cmAr=CM_AR[s.cm]||s.cm, cnEn=C_BY[s.c].en, cnAr=C_BY[s.c].ar;
  return {
    iso:s.c, cm:s.cm, sec:'dq', tag:'dq', s:s, field:'usd',
    indicator:L('Implied exchange rate in the '+s.cur+' price series for '+cmEn+', '+cnEn+' (local price ÷ US-dollar price, FAO conversion)',
                'سعر الصرف الضمني في سلسلة '+cmAr+' بـ'+s.cur+' في '+cnAr+' (السعر المحلي ÷ سعر الدولار، تحويل المنظمة)'),
    year:(ymY(best.rows[0][0])+'-'+ymY(lastRow[0])),
    title:L('The dollar price for '+cnEn+' is converted at a fixed '+num(best.fx,1)+' '+s.cur+' per dollar while the local price moved '+best.localMove.toFixed(0)+'%',
            'يُحوَّل سعر الدولار في '+cnAr+' بسعر ثابت '+num(best.fx,1)+' '+s.cur+' للدولار بينما تحرك السعر المحلي '+best.localMove.toFixed(0)+'%'),
    value:L('implied rate constant within '+(best.cv/100).toFixed(3)+' (CV '+best.cv.toFixed(2)+'%) over '+best.rows.length+' months','سعر الصرف الضمني ثابت بحدود '+(best.cv/100).toFixed(3)+' (معامل تباين '+best.cv.toFixed(2)+'%) خلال '+best.rows.length+' شهرًا'),
    figure:best.fx, unitPct:false,
    formula:L('implied rate(m) = local price(m) / USD price(m)\nmean = '+num(best.fx,2)+' '+s.cur+' per USD, standard deviation = '+num(sd(best.rows.map(function(r){return r[1]/r[3];})),4)+'\nlocal price moved from '+num(best.rows[0][1])+' to '+num(lastRow[1])+' ('+best.localMove.toFixed(0)+'%)\nUSD price moved from '+num(best.rows[0][3],2)+' to '+num(lastRow[3],2)+' ('+(pct(best.rows[0][3],lastRow[3])).toFixed(0)+'%)',
              'سعر الصرف الضمني(ش) = السعر المحلي(ش) / سعر الدولار(ش)\nالمتوسط = '+num(best.fx,2)+' '+s.cur+' للدولار، الانحراف المعياري = '+num(sd(best.rows.map(function(r){return r[1]/r[3];})),4)+'\nتحرك السعر المحلي من '+num(best.rows[0][1])+' إلى '+num(lastRow[1])+' ('+best.localMove.toFixed(0)+'%)\nوتحرك سعر الدولار من '+num(best.rows[0][3],2)+' إلى '+num(lastRow[3],2)+' ('+(pct(best.rows[0][3],lastRow[3])).toFixed(0)+'%)'),
    assumption:L('The conversion rate is whatever FAO applied that month. Where a country runs an official rate and a parallel rate, the source uses one of them and this app does not substitute the other; the point of this analysis is to expose that, not to correct it.',
                 'سعر التحويل هو ما طبقته المنظمة ذلك الشهر. وحيث يوجد سعر رسمي وسعر موازٍ تستخدم المنظمة أحدهما ولا يستبدل هذا التطبيق الآخر؛ والغرض من التحليل كشف ذلك لا تصحيحه.'),
    conclusion:L('Read the dollar figures for this country as being at the source\'s own rate, not at the rate people actually traded at. In Lebanon the peg of 1,507.5 pounds to the dollar survived on paper long after the market had moved by more than an order of magnitude, so the dollar prices in this dataset understate how expensive food became for anyone buying dollars, while the local-currency prices do not. That is why the compare screen labels this country\'s dollar per kilogram figure and why no cross-country dollar ranking here should be read as a purchasing-power ranking.',
                'اقرأ أرقام الدولار لهذا البلد بسعر المصدر نفسه لا بالسعر الذي تعامل به الناس فعلًا. في لبنان بقي تثبيت 1507.5 ليرة للدولار على الورق بعد أن تحرك السوق بأكثر من مرتبة عشرية، فأسعار الدولار في هذه المجموعة تقلل ما أصبح عليه الغذاء بالنسبة لمن يشتري الدولار، بينما لا تفعل ذلك الأسعار بالعملة المحلية. ولهذا تُعلَّم هذه الدولة في شاشة المقارنة، ولا ينبغي قراءة أي ترتيب دولاري هنا كترتيب قدرة شرائية.'),
    chart:null
  };
}
