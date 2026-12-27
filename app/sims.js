/* Simulations. Each prints its formula, separates measured from projected, and offers a reverse calculation. */
'use strict';

var BASKET=[
 {slot:L('Wheat flour','دقيق القمح'), names:['Wheat (flour)','Wheat (flour, white)','Wheat (flour, imported)','Wheat (flour, brown)'], qty:15},
 {slot:L('Rice','الأرز'), names:['Rice (unpackaged)','Rice','Rice (imported)','Rice (Imported)','Rice (Non-Basmati, imported)','Rice (Egyptian, imported)'], qty:5},
 {slot:L('Sugar','السكر'), names:['Sugar','Sugar (white)','Sugar (white, imported)'], qty:3},
 {slot:L('Vegetable oil','الزيت النباتي'), names:['Vegetable oil','Vegetable Oil','Sunflower oil','Palm oil','Vegetable oil (refined)'], qty:2},
 {slot:L('Lentils','العدس'), names:['Lentils','Lentils (red)'], qty:2},
 {slot:L('Beans','الفول'), names:['Beans','Beans (fava, Egyptian)','Beans (white)','Beans (mixed)','Beans (red)'], qty:2},
 {slot:L('Milk','اللبن'), names:['Milk','Milk (pasteurised)','Milk (fresh)','Milk (Full cream, Long life)'], qty:8},
 {slot:L('Eggs','البيض'), names:['Eggs'], qty:30},
 {slot:L('Potatoes','البطاطس'), names:['Potatoes','Potatoes (medium size)','Potatoes (white)'], qty:5},
 {slot:L('Onions','البصل'), names:['Onions','Onion (dry)'], qty:4},
 {slot:L('Tomatoes','الطماطم'), names:['Tomatoes','Tomatoes (green house)'], qty:4},
 {slot:L('Chicken','الدجاج'), names:['Chicken','Chicken (meat)','Chicken meat','Chicken meat (fresh)','Chicken meat (whole, fresh)'], qty:4}
];
function basketFor(iso){
  var items=[];
  BASKET.forEach(function(b){
    for(var i=0;i<b.names.length;i++){
      var s=pickSeries(iso,b.names[i]);
      if(s&&s.p.length>=24){ items.push({slot:b.slot,s:s,qty:b.qty}); return; }
    }
  });
  return items;
}
function basketCost(items,field){
  /* months where every item has a value: no estimation, no partial basket */
  if(!items.length)return [];
  var common=null;
  items.forEach(function(it){
    var set={};
    it.s.p.forEach(function(r){ if(r[F[field]]!==null&&r[F[field]]!==undefined) set[r[0]]=1; });
    if(common===null){ common=set; }
    else { var n={}; Object.keys(common).forEach(function(k){ if(set[k]) n[k]=1; }); common=n; }
  });
  var months=Object.keys(common).map(Number).sort(function(a,b){return a-b;});
  return months.map(function(ym){
    var c=0;
    items.forEach(function(it){ c+= it.qty*valAt(it.s,ym,field); });
    return {ym:ym, v:c};
  });
}
var SIMS=[
{
 id:'basket',
 title:L('Staple basket cost per household','كلفة سلة الغذاء الأساسية للأسرة'),
 intro:L('A fixed monthly basket of up to twelve staples, priced at the retail series of the chosen country. Measured months use published prices only; the projection extends the last 12 months\' monthly growth.','سلة شهرية ثابتة من اثني عشر غذاءً أساسيًا كحد أقصى، مسعّرة بسلاسل التجزئة في البلد المختار. الأشهر المقاسة تستخدم الأسعار المنشورة فقط؛ والإسقاط يمد نمو الأشهر الاثني عشر الأخيرة.'),
 controls:[{id:'iso',type:'country',def:'EGY',label:L('Country','البلد')},
           {id:'horizon',type:'number',def:12,min:1,max:24,label:L('Projection months','أشهر الإسقاط')},
           {id:'target',type:'number',def:0,min:0,label:L('Reverse: target monthly basket cost (local currency)','عكسي: الكلفة الشهرية المستهدفة للسلة (بالعملة المحلية)')}],
 run:function(p){
   var items=basketFor(p.iso);
   if(items.length<5)return null;
   var cost=basketCost(items,'local');
   if(cost.length<12)return null;
   var last=cost[cost.length-1];
   var y1=cost[cost.length-13];
   var g=Math.pow(last.v/y1.v,1/12)-1;
   var proj=[];
   for(var k=1;k<=p.horizon;k++) proj.push({ym:addMonths(last.ym,k), v:last.v*Math.pow(1+g,k)});
   var cur=items[0].s.cur;
   var itemsTxt=items.map(function(it){return (it.slot.en)+' '+it.qty+' '+(it.s.un==='1 unit'?'unit':it.s.un);}).join(', ');
   var itemsTxtAr=items.map(function(it){return (it.slot.ar)+' '+it.qty+' '+(it.s.un==='1 unit'?'وحدة':it.s.un);}).join('، ');
   var stats=[
     {label:L('Basket cost, latest month','كلفة السلة في آخر شهر'),value:num(last.v)+' '+cur+' ('+fmtMonth(last.ym,currentLang())+')',tone:''},
     {label:L('Same basket 12 months earlier','السلة نفسها قبل 12 شهرًا'),value:num(y1.v)+' '+cur,tone:''},
     {label:L('Monthly growth used for the projection','النمو الشهري المستخدم في الإسقاط'),value:pctTxt(g*100,2),tone:g>0?'up':'down'},
     {label:L('Items priced','عدد الأصناف المسعّرة'),value:String(items.length),tone:''}
   ];
   var formEn='cost(m) = sum over items of quantity × price(m)\n         = '+itemsTxt+'\nlatest month: '+num(last.v)+' '+cur+'\nmonthly growth g = (cost('+fmtMonth(last.ym,'en')+') ÷ cost('+fmtMonth(y1.ym,'en')+'))^(1/12) − 1 = '+pctTxt(g*100,2)+'\nprojection: cost('+fmtMonth(last.ym,'en')+'+k) = '+num(last.v)+' × (1 + '+g.toFixed(5)+')^k';
   var formAr='الكلفة(ش) = مجموع (الكمية × السعر(ش)) لكل صنف\n         = '+itemsTxtAr+'\nآخر شهر: '+num(last.v)+' '+cur+'\nالنمو الشهري g = (كلفة '+fmtMonth(last.ym,'ar')+' ÷ كلفة '+fmtMonth(y1.ym,'ar')+')^(1/12) − 1 = '+pctTxt(g*100,2)+'\nالإسقاط: الكلفة('+fmtMonth(last.ym,'ar')+'+ك) = '+num(last.v)+' × (1 + '+g.toFixed(5)+')^ك';
   return {
     stats:stats,
     chart:{measured:cost.slice(-60),projected:proj,ymBreak:last.ym,
            labelMeasured:L('Measured basket cost','كلفة السلة المقاسة'),labelProjected:L('Projected at the last 12 months\' monthly growth','الإسقاط بنمو الأشهر الاثني عشر الأخيرة')},
     formula:L(formEn,formAr),
     note:L('Every item in the basket must be published in a month for that month to be costed, so no month is a partial basket. '+cost.length+' months qualified.','يجب أن تُنشر جميع أصناف السلة في الشهر لتُحسب كلفته، فلا شهر بسلة جزئية. تأهّل '+cost.length+' شهرًا.'),
     reverse:p.target>0?{
       label:L('Reverse: uniform price shock needed to reach the target basket cost','عكسي: الصدمة السعرية الموحدة اللازمة للوصول إلى الكلفة المستهدفة'),
       text:L('Required shock = (target ÷ current − 1) × 100 = ('+num(p.target)+' ÷ '+num(last.v)+' − 1) × 100 = '+pctTxt((p.target/last.v-1)*100)+' — that is the change every item in the basket would have to take, at once, for the basket to cost '+num(p.target)+' '+cur+'.',
              'الصدمة المطلوبة = (الهدف ÷ الحالي − 1) × 100 = ('+num(p.target)+' ÷ '+num(last.v)+' − 1) × 100 = '+pctTxt((p.target/last.v-1)*100)+' — أي التغيّر الذي يجب أن يطرأ على كل صنف في السلة دفعة واحدة لتكلّف السلة '+num(p.target)+' '+cur+'.')
     }:null
   };
 }
},
{
 id:'fx',
 title:L('Currency and world price pass-through','تمرير سعر الصرف والسعر العالمي'),
 intro:L('A local price is the world price times the exchange rate plus the domestic wedge. This simulation moves the two inputs and shows the local price that follows, keeping the measured history beside it.','السعر المحلي هو السعر العالمي مضروبًا في سعر الصرف مضافًا إليه الهامش المحلي. تحرّك هذه المحاكاة المُدخلين وتعرض السعر المحلي الناتج، مع إبقاء التاريخ المقاس إلى جانبه.'),
 controls:[{id:'iso',type:'country',def:'EGY',label:L('Country','البلد')},
           {id:'cm',type:'commodity',def:'Wheat (flour)',label:L('Commodity','السلعة')},
           {id:'world',type:'number',def:10,min:-50,max:100,label:L('World price change %','تغيّر السعر العالمي %')},
           {id:'fx',type:'number',def:25,min:-50,max:200,label:L('Exchange rate change % (depreciation positive)','تغيّر سعر الصرف % (الإهلاك بالموجب)')},
           {id:'target',type:'number',def:0,min:0,label:L('Reverse: target local price','عكسي: السعر المحلي المستهدف')}],
 run:function(p){
   var s=pickSeries(p.iso,p.cm); if(!s)return null;
   var L1=lastObs(s,'local'), U1=lastObs(s,'usd');
   if(!L1||!U1)return null;
   var ym=Math.min(L1.ym,U1.ym);
   var base=valAt(s,ym,'local'), usd=valAt(s,ym,'usd');
   if(base===null||usd===null)return null;
   var next=base*(1+p.world/100)*(1+p.fx/100);
   var meas=windowVals(s,'local',addMonths(ym,-47),ym).filter(function(x){return x.v!==null;});
   var proj=[];
   for(var k=1;k<=6;k++) proj.push({ym:addMonths(ym,k), v:base*Math.pow(next/base,1/6*k)});
   var fxImplied=base/usd;
   var stats=[
     {label:L('Latest local price','آخر سعر محلي'),value:num(base)+' '+s.cur+' ('+fmtMonth(ym,currentLang())+')',tone:''},
     {label:L('Implied exchange rate','سعر الصرف الضمني'),value:num(fxImplied)+' '+s.cur+' per USD',tone:''},
     {label:L('Simulated local price','السعر المحلي المحاكى'),value:num(next)+' '+s.cur,tone:next>base?'up':'down'},
     {label:L('Change','التغيّر'),value:pctTxt((next/base-1)*100),tone:next>base?'up':'down'}
   ];
   var formEn='P_next = P_now × (1 + world%) × (1 + FX%)\n= '+num(base)+' × (1 + '+p.world+'/100) × (1 + '+p.fx+'/100)\n= '+num(base)+' × '+num(1+p.world/100,3)+' × '+num(1+p.fx/100,3)+'\n= '+num(next)+' '+s.cur+'\nimplied exchange rate now = '+num(base)+' ÷ '+num(usd,3)+' = '+num(fxImplied);
   var formAr='السعر التالي = السعر الحالي × (1 + السعر العالمي%) × (1 + سعر الصرف%)\n= '+num(base)+' × (1 + '+p.world+'/100) × (1 + '+p.fx+'/100)\n= '+num(base)+' × '+num(1+p.world/100,3)+' × '+num(1+p.fx/100,3)+'\n= '+num(next)+' '+s.cur+'\nسعر الصرف الضمني الآن = '+num(base)+' ÷ '+num(usd,3)+' = '+num(fxImplied);
   var rev=null;
   if(p.target>0){
     var reqFx=(p.target/(base*(1+p.world/100))-1)*100;
     rev={label:L('Reverse: exchange-rate move needed to reach the target local price','عكسي: حركة سعر الصرف اللازمة للوصول إلى السعر المحلي المستهدف'),
          text:L('Required FX change = (target ÷ (P_now × (1 + world%)) − 1) × 100 = ('+num(p.target)+' ÷ ('+num(base)+' × '+num(1+p.world/100,3)+') − 1) × 100 = '+pctTxt(reqFx)+'. At a world price change of '+p.world+'%, that is the currency move that would take the local price to '+num(p.target)+' '+s.cur+'.',
                 'تغيّر سعر الصرف المطلوب = (الهدف ÷ (السعر الحالي × (1 + السعر العالمي%)) − 1) × 100 = ('+num(p.target)+' ÷ ('+num(base)+' × '+num(1+p.world/100,3)+') − 1) × 100 = '+pctTxt(reqFx)+'. عند تغيّر عالمي '+p.world+'%، هذه هي حركة العملة التي تصل بالسعر المحلي إلى '+num(p.target)+' '+s.cur+'.')};
   }
   return {
     stats:stats,
     chart:{measured:meas,projected:proj,ymBreak:ym,
            labelMeasured:L('Measured local price','السعر المحلي المقاس'),labelProjected:L('Projected path to the simulated price over 6 months','المسار المتوقع إلى السعر المحاكى خلال 6 أشهر')},
     formula:L(formEn,formAr),
     note:L('The world price and the exchange rate are the only drivers here; the domestic margin is assumed unchanged, which is the conservative case because margins usually widen when the currency moves.','السعر العالمي وسعر الصرف هما المحركان الوحيدان هنا؛ ويُفترض ثبات الهامش المحلي، وهو الحال المتحفظ لأن الهوامش تتسع عادة عند تحرك العملة.'),
     reverse:rev
   };
 }
},
{
 id:'ew',
 title:L('Early-warning trigger','مشغّل الإنذار المبكر'),
 intro:L('The alert level of a series month by month, against a threshold you set. The projection asks a simple question: if the price simply stays where it is, does the alert stay on?','مستوى الإنذار لسلسلة شهرًا بشهر مقابل عتبة تحددها. يسأل الإسقاط سؤالًا بسيطًا: إذا بقي السعر مكانه، هل يبقى الإنذار مضاءً؟'),
 controls:[{id:'iso',type:'country',def:'EGY',label:L('Country','البلد')},
           {id:'cm',type:'commodity',def:'Wheat (flour)',label:L('Commodity','السلعة')},
           {id:'thr',type:'number',def:30,min:5,max:200,label:L('Alert threshold %','عتبة الإنذار %')},
           {id:'target',type:'number',def:0,min:0,label:L('Reverse: target price (local currency)','عكسي: السعر المستهدف (بالعملة المحلية)')}],
 run:function(p){
   var s=pickSeries(p.iso,p.cm); if(!s)return null;
   var field=hasReal(s)?'real':'local';
   var L1=lastObs(s,field); if(!L1)return null;
   var hist=[];
   for(var k=47;k>=0;k--){
     var ym=addMonths(L1.ym,-k);
     var v=valAt(s,ym,field); if(v===null)continue;
     var m=ymM(ym), vals=[];
     for(var y=ymY(ym)-1;y>=ymY(ym)-5;y--){var q=valAt(s,y*100+m,field);if(q!==null)vals.push(q);}
     if(vals.length<3)continue;
     hist.push({ym:ym, v:(v/mean(vals)-1)*100, price:v});
   }
   if(hist.length<12)return null;
   var cur=hist[hist.length-1];
   var proj=[];
   for(var k2=1;k2<=6;k2++){
     var ym2=addMonths(L1.ym,k2), m2=ymM(ym2), vals2=[];
     for(var y2=ymY(ym2)-1;y2>=ymY(ym2)-5;y2--){var q2=valAt(s,y2*100+m2,field);if(q2!==null)vals2.push(q2);}
     if(vals2.length<3)continue;
     proj.push({ym:ym2, v:(L1.v/mean(vals2)-1)*100, price:L1.v});
   }
   var over=hist.filter(function(h){return h.v>=p.thr;}).length;
   var stats=[
     {label:L('Alert level now','مستوى الإنذار الآن'),value:pctTxt(cur.v),tone:cur.v>=p.thr?'up':''},
     {label:L('Threshold','العتبة'),value:pctTxt(p.thr),tone:''},
     {label:L('Months above threshold in the last 48','أشهر فوق العتبة في آخر 48'),value:over+' of '+hist.length,tone:over>0?'up':''},
     {label:L('Status','الحالة'),value:cur.v>=p.thr?L('alert on','الإنذار مضاء').en:L('below threshold','دون العتبة').en,tone:cur.v>=p.thr?'up':'down'}
   ];
   stats[3].value=cur.v>=p.thr?currentLang()==='ar'?'الإنذار مضاء':'alert on':currentLang()==='ar'?'دون العتبة':'below threshold';
   var formEn='alert level(m) = (P(m) ÷ mean of the same calendar month in the 5 previous years − 1) × 100\nnow: ('+num(cur.price)+' ÷ mean − 1) × 100 = '+pctTxt(cur.v)+'\nthreshold = '+pctTxt(p.thr)+' -> '+(cur.v>=p.thr?'ALERT':'no alert');
   var formAr='مستوى الإنذار(ش) = (السعر(ش) ÷ متوسط الشهر نفسه في الأعوام الخمسة السابقة − 1) × 100\nالآن: ('+num(cur.price)+' ÷ المتوسط − 1) × 100 = '+pctTxt(cur.v)+'\nالعتبة = '+pctTxt(p.thr)+' -> '+(cur.v>=p.thr?'إنذار':'بلا إنذار');
   var rev=null;
   if(p.target>0){
     var m3=ymM(L1.ym), vals3=[];
     for(var y3=ymY(L1.ym)-1;y3>=ymY(L1.ym)-5;y3--){var q3=valAt(s,y3*100+m3,field);if(q3!==null)vals3.push(q3);}
     var avg3=mean(vals3);
     var trig=avg3*(1+p.thr/100);
     rev={label:L('Reverse: the price that would trip the threshold this month','عكسي: السعر الذي يُشعل العتبة هذا الشهر'),
          text:L('Trigger price = seasonal average × (1 + threshold) = '+num(avg3)+' × '+num(1+p.thr/100,3)+' = '+num(trig)+'. The latest price is '+num(L1.v)+', which is '+pctTxt((L1.v/trig-1)*100)+' away from that trigger. Your target of '+num(p.target)+' would sit at an alert level of '+pctTxt((p.target/avg3-1)*100)+'.',
                 'سعر الإشعال = المتوسط الموسمي × (1 + العتبة) = '+num(avg3)+' × '+num(1+p.thr/100,3)+' = '+num(trig)+'. السعر الأخير '+num(L1.v)+'، ويبعد '+pctTxt((L1.v/trig-1)*100)+' عن هذا الحد. هدفك '+num(p.target)+' يقع عند مستوى إنذار '+pctTxt((p.target/avg3-1)*100)+'.')};
   }
   return {
     stats:stats,
     chart:{measured:hist.map(function(h){return {ym:h.ym,v:h.v};}),projected:proj,ymBreak:L1.ym,
            labelMeasured:L('Measured alert level','مستوى الإنذار المقاس'),labelProjected:L('If the price stays at its latest level','إذا بقي السعر عند آخر مستوى'),threshold:p.thr},
     formula:L(formEn,formAr),
     note:L('The projection holds the price flat and recomputes the seasonal norm forward, so it shows whether an alert is a price event or a calendar effect.','يُثبّت الإسقاط السعر ويعيد حساب المعدل الموسمي للأمام، فيُظهر هل الإنذار حدث سعري أم أثر تقويمي.'),
     reverse:rev
   };
 }
},
{
 id:'seasonal',
 title:L('Seasonal projection of the next 12 months','الإسقاط الموسمي للأشهر الاثني عشر القادمة'),
 intro:L('The measured seasonal pattern of a series, applied to its latest price, produces a projected path. The reverse calculation asks what price would be needed to reach a target you set.','النمط الموسمي المقاس للسلسلة، مطبقًا على آخر سعر، ينتج مسارًا متوقعًا. ويسأل الحساب العكسي عن السعر اللازم للوصول إلى هدف تحدده.'),
 controls:[{id:'iso',type:'country',def:'EGY',label:L('Country','البلد')},
           {id:'cm',type:'commodity',def:'Tomatoes',label:L('Commodity','السلعة')},
           {id:'target',type:'number',def:0,min:0,label:L('Reverse: target price in 12 months (local currency)','عكسي: السعر المستهدف بعد 12 شهرًا (بالعملة المحلية)')}],
 run:function(p){
   var s=pickSeries(p.iso,p.cm); if(!s)return null;
   var L1=lastObs(s,'local'); if(!L1)return null;
   var byM={};for(var m=1;m<=12;m++)byM[m]=[];
   for(var i=0;i<s.p.length;i++){var r=s.p[i];if(r[0]>=addMonths(L1.ym,-119)&&r[1]!==null&&r[1]!==undefined)byM[ymM(r[0])].push(r[1]);}
   var fac={},ok=0;
   for(var m2=1;m2<=12;m2++){ if(byM[m2].length>=3){ fac[m2]=mean(byM[m2]); ok++; } }
   if(ok<8)return null;
   var all=[];Object.keys(fac).forEach(function(k){all.push(fac[k]);});
   var base=mean(all);
   var lastFac=fac[ymM(L1.ym)];
   if(!lastFac)return null;
   var proj=[];
   for(var k=1;k<=12;k++){
     var ym=addMonths(L1.ym,k), f=fac[ymM(ym)];
     if(!f)continue;
     proj.push({ym:ym, v:L1.v*(f/lastFac)});
   }
   var meas=windowVals(s,'local',addMonths(L1.ym,-47),L1.ym).filter(function(x){return x.v!==null;});
   var end12=proj.length?proj[proj.length-1].v:null;
   var stats=[
     {label:L('Latest price','آخر سعر'),value:num(L1.v)+' '+s.cur+' ('+fmtMonth(L1.ym,currentLang())+')',tone:''},
     {label:L('Projected in 12 months','المتوقع بعد 12 شهرًا'),value:end12?num(end12)+' '+s.cur:'—',tone:end12>L1.v?'up':'down'},
     {label:L('Projected change','التغيّر المتوقع'),value:end12?pctTxt((end12/L1.v-1)*100):'—',tone:end12>L1.v?'up':'down'},
     {label:L('Months with a usable seasonal factor','الأشهر التي لها معامل موسمي صالح'),value:ok+' of 12',tone:''}
   ];
   var formEn='factor(m) = mean price of calendar month m over the last 10 years\nprojection(m) = P_now × factor(m) ÷ factor(month of P_now)\n= '+num(L1.v)+' × factor('+MONTHS_EN[ymM(L1.ym)-1]+') ÷ factor('+MONTHS_EN[ymM(L1.ym)-1]+') -> '+ (end12?num(end12)+' in 12 months':'—');
   var formAr='المعامل(ش) = متوسط سعر الشهر الميلادي ش خلال آخر 10 أعوام\nالإسقاط(ش) = السعر الحالي × المعامل(ش) ÷ المعامل(شهر السعر الحالي)\n= '+num(L1.v)+' × المعامل ÷ المعامل -> '+(end12?num(end12)+' بعد 12 شهرًا':'—');
   var rev=null;
   if(p.target>0&&end12){
     var need=(p.target/L1.v-1)*100;
     rev={label:L('Reverse: the change needed to reach your target in 12 months','عكسي: التغيّر اللازم للوصول إلى هدفك بعد 12 شهرًا'),
          text:L('Required change = (target ÷ latest − 1) × 100 = ('+num(p.target)+' ÷ '+num(L1.v)+' − 1) × 100 = '+pctTxt(need)+'. The seasonal path alone delivers '+pctTxt((end12/L1.v-1)*100)+', so the gap between the two is what would have to come from something other than season: '+pctTxt(need-(end12/L1.v-1)*100)+'.',
                 'التغيّر المطلوب = (الهدف ÷ الحالي − 1) × 100 = ('+num(p.target)+' ÷ '+num(L1.v)+' − 1) × 100 = '+pctTxt(need)+'. المسار الموسمي وحده يحقق '+pctTxt((end12/L1.v-1)*100)+'، فالفارق بينهما هو ما يجب أن يأتي من غير الموسم: '+pctTxt(need-(end12/L1.v-1)*100)+'.')};
   }
   return {
     stats:stats,
     chart:{measured:meas,projected:proj,ymBreak:L1.ym,
            labelMeasured:L('Measured price','السعر المقاس'),labelProjected:L('Projected seasonal path','المسار الموسمي المتوقع')},
     formula:L(formEn,formAr),
     note:L('The projection carries the seasonal shape, not a trend: it is the price path if this year behaves like the average of the last ten.','يحمل الإسقاط الشكل الموسمي لا الاتجاه: هو مسار السعر إذا تصرّف هذا العام مثل متوسط العشر سنوات الماضية.'),
     reverse:rev
   };
 }
},
{
 id:'parity',
 title:L('Import parity against the world benchmark','تكافؤ الاستيراد مقابل المرجع العالمي'),
 intro:L('The domestic dollar price per kilogram next to FAO\'s world benchmark for the same grain, with the domestic margin as the dial.','السعر المحلي بالدولار للكيلوغرام إلى جانب مرجع المنظمة العالمي للحبوب نفسها، والهامش المحلي هو المُدخل.'),
 controls:[{id:'iso',type:'country',def:'EGY',label:L('Country','البلد')},
           {id:'cm',type:'commodity',def:'Wheat (flour)',label:L('Commodity','السلعة')},
           {id:'margin',type:'number',def:15,min:0,max:200,label:L('Domestic margin over the benchmark %','الهامش المحلي فوق المرجع %')},
           {id:'target',type:'number',def:0,min:0,label:L('Reverse: target domestic price, USD per kg','عكسي: السعر المحلي المستهدف، دولار للكيلوغرام')}],
 run:function(p){
   var s=pickSeries(p.iso,p.cm); if(!s)return null;
   var b=intlSeries(p.cm); if(!b)return null;
   if(s.cv===null||s.cv===undefined)return null;
   var L1=lastObs(s,'usd'); if(!L1)return null;
   var dom=[];
   for(var k=23;k>=0;k--){
     var ym=addMonths(L1.ym,-k);
     var d=usdPerKg(s,ym); if(d===null)continue;
     var bv=valAt(b,ym,'usd'); if(bv===null)continue;
     dom.push({ym:ym,v:d,bench:bv*b.cv});
   }
   if(dom.length<6)return null;
   var last=dom[dom.length-1];
   var implied=last.bench*(1+p.margin/100);
   var proj=[];
   for(var k2=1;k2<=6;k2++)proj.push({ym:addMonths(last.ym,k2), v:implied});
   var stats=[
     {label:L('Domestic USD/kg now','السعر المحلي دولار/كغ الآن'),value:num(last.v,3)+' ('+fmtMonth(last.ym,currentLang())+')',tone:''},
     {label:L('World benchmark USD/kg','المرجع العالمي دولار/كغ'),value:num(last.bench,3),tone:''},
     {label:L('Implied price at this margin','السعر المستنتج عند هذا الهامش'),value:num(implied,3)+' USD/kg',tone:implied>last.v?'up':'down'},
     {label:L('Gap to the measured price','الفارق عن السعر المقاس'),value:pctTxt((last.v/implied-1)*100),tone:last.v>implied?'up':'down'}
   ];
   var formEn='domestic USD/kg = benchmark USD/kg × (1 + margin)\n= '+num(last.bench,3)+' × (1 + '+p.margin+'/100) = '+num(implied,3)+'\nmeasured domestic USD/kg = '+num(last.v,3)+'\ndifference = measured ÷ implied − 1 = '+pctTxt((last.v/implied-1)*100);
   var formAr='السعر المحلي دولار/كغ = المرجع دولار/كغ × (1 + الهامش)\n= '+num(last.bench,3)+' × (1 + '+p.margin+'/100) = '+num(implied,3)+'\nالسعر المحلي المقاس = '+num(last.v,3)+'\nالفرق = المقاس ÷ المستنتج − 1 = '+pctTxt((last.v/implied-1)*100);
   var rev=null;
   if(p.target>0){
     var mreq=(p.target/last.bench-1)*100;
     rev={label:L('Reverse: the margin implied by a target domestic price','عكسي: الهامش الذي يعنيه سعر محلي مستهدف'),
          text:L('Implied margin = (target ÷ benchmark − 1) × 100 = ('+num(p.target,3)+' ÷ '+num(last.bench,3)+' − 1) × 100 = '+pctTxt(mreq)+'. The margin actually observed today is '+pctTxt((last.v/last.bench-1)*100)+', so your target is '+(mreq<(last.v/last.bench-1)*100?'below':'above')+' the price now on the shelf.',
                 'الهامش المستنتج = (الهدف ÷ المرجع − 1) × 100 = ('+num(p.target,3)+' ÷ '+num(last.bench,3)+' − 1) × 100 = '+pctTxt(mreq)+'. الهامش المرصود اليوم '+pctTxt((last.v/last.bench-1)*100)+'، فهدفك '+(mreq<(last.v/last.bench-1)*100?'أدنى من':'أعلى من')+' السعر المعروض الآن.')};
   }
   return {
     stats:stats,
     chart:{measured:dom.map(function(d){return {ym:d.ym,v:d.v};}),projected:proj,ymBreak:last.ym,
            labelMeasured:L('Measured domestic USD per kg','السعر المحلي المقاس دولار/كغ'),labelProjected:L('Projected at the chosen margin','المتوقع عند الهامش المختار')},
     formula:L(formEn,formAr),
     note:L('The benchmark is an export price for a different grade, so this is a parity check on the direction and size of the domestic wedge, not a cost build-up.','المرجع سعر تصدير لدرجة مختلفة، فهذا فحص تكافؤ لاتجاه وحجم الهامش المحلي لا بناء تكلفة.'),
     reverse:rev
   };
 }
}
];
