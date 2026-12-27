# -*- coding: utf-8 -*-
import json,csv,collections,sys,math,os
sys.path.insert(0,'.')
from ar_commodity import AR_COMMODITY

B='.'
SER=list(csv.DictReader(open(B+'series.csv')))
IDX={r['uuid']:r for r in json.load(open(B+'series_index.json'))}
PR=collections.defaultdict(list)
for p in csv.DictReader(open(B+'prices.csv')):
    PR[p['uuid']].append(p)

COUNTRIES=[
 ("EGY","Egypt","مصر",1,"Egypt","مصر"),
 ("SAU","Saudi Arabia","السعودية",2,"Gulf & Mashreq","الخليج والمشرق"),
 ("JOR","Jordan","الأردن",2,"Gulf & Mashreq","الخليج والمشرق"),
 ("TUR","Türkiye","تركيا",2,"Türkiye","تركيا"),
 ("ZAF","South Africa","جنوب أفريقيا",2,"South Africa","جنوب أفريقيا"),
 ("LBN","Lebanon","لبنان",3,"Gulf & Mashreq","الخليج والمشرق"),
 ("SYR","Syrian Arab Republic","سوريا",3,"Gulf & Mashreq","الخليج والمشرق"),
 ("IRQ","Iraq","العراق",3,"Gulf & Mashreq","الخليج والمشرق"),
 ("PSE","Occupied Palestinian Territory","فلسطين (الأراضي المحتلة)",3,"Gulf & Mashreq","الخليج والمشرق"),
 ("ISR","Israel","إسرائيل",3,"Gulf & Mashreq","الخليج والمشرق"),
 ("YEM","Yemen","اليمن",3,"Gulf & Mashreq","الخليج والمشرق"),
 ("LBY","Libyan Arab Jamahiriya","ليبيا",3,"North Africa & Sahel","شمال أفريقيا والساحل"),
 ("TUN","Tunisia","تونس",3,"North Africa & Sahel","شمال أفريقيا والساحل"),
 ("DZA","Algeria","الجزائر",3,"North Africa & Sahel","شمال أفريقيا والساحل"),
 ("TCD","Chad","تشاد",3,"North Africa & Sahel","شمال أفريقيا والساحل"),
 ("MRT","Mauritania","موريتانيا",3,"North Africa & Sahel","شمال أفريقيا والساحل"),
 ("SDN","Sudan","السودان",3,"Nile & Horn","النيل والقرن"),
 ("SSD","South Sudan","جنوب السودان",3,"Nile & Horn","النيل والقرن"),
 ("ETH","Ethiopia","إثيوبيا",3,"Nile & Horn","النيل والقرن"),
 ("DJI","Djibouti","جيبوتي",3,"Nile & Horn","النيل والقرن"),
 ("SOM","Somalia","الصومال",3,"Nile & Horn","النيل والقرن"),
 ("KEN","Kenya","كينيا",3,"Nile & Horn","النيل والقرن"),
 ("CYP","Cyprus","قبرص",3,"Eastern Mediterranean","شرق المتوسط"),
 ("IPS","INTERNATIONAL PRICES","الأسعار الدولية (مرجع)",9,"International benchmarks","مراجع دولية"),
]
CMAP={c[0]:c for c in COUNTRIES}

def group_of(c):
    x=c.lower()
    for k in ('wheat','maize','rice','sorghum','millet','barley','teff','bulgur','couscous','semolina','macaroni','pasta','bread','maize meal'):
        if k in x: return 'cereal'
    if 'crude oil' in x: return 'other'
    if 'oil' in x: return 'oil'
    if any(k in x for k in ('beans','lentils','chickpeas','groundnuts','soybean','rapeseed','sunflowerseed','palmkernel')): return 'pulse'
    if any(k in x for k in ('chicken','beef','beaf','mutton','lamb','goat','camel','sheep','fish','poultry','meat')): return 'meat'
    if any(k in x for k in ('milk','egg','dairy','butter','cheese')): return 'dairy'
    if any(k in x for k in ('potato','tomato','onion','okra','eggplant','cabbage','cucumber')): return 'vegetable'
    if any(k in x for k in ('banana','apple','orange','date')): return 'fruit'
    if 'sugar' in x: return 'sugar'
    return 'other'

def ym(d):
    y,m,_=d.split('-'); return int(y)*100+int(m)

def months_between(a,b):
    return (b//100-a//100)*12+(b%100-a%100)+1

def parse_unit(u):
    import re
    s=u.strip().lower()
    if s=='kg': return 1.0
    if s=='tonne': return 1000.0
    m=re.match(r'^([\d.]+)\s*(kg|kgs|gms|g|gram|grams)$',s)
    if m:
        q=float(m.group(1)); unit=m.group(2)
        if unit in ('gms','g','gram','grams'): q=q/1000.0
        return q
    return None

DQ=[]
def dq(name,status,detail,count=None):
    DQ.append({'check':name,'status':status,'detail':detail,'count':count})

series_out=[]
zero_gap=[]; conv_fix=[]; mism=[]; construn=[]
skipped=[]
for r in SER:
    u=r['uuid']
    pts=sorted(PR[u],key=lambda x:x['date'])
    if not pts:
        skipped.append(u); continue
    idx=IDX[u]
    calc=any(p['period']=='monthly' and p.get('calculated') for p in idx['periodicity'])
    conv=None
    if r['conv'] not in ('','None'):
        try: conv=float(r['conv'])
        except: conv=None
    kg=parse_unit(r['unit'])
    conv_used=conv
    if kg is not None and kg!=1.0:
        expected=1.0/kg
        if conv is None or abs(conv-expected)/expected>0.005:
            conv_fix.append({'uuid':u,'country':r['country'],'market':r['market'],'commodity':r['commodity'],
                             'unit':r['unit'],'conv_source':conv,'conv_expected':round(expected,6)})
            conv_used=round(expected,6)
    rows=[]
    for p in pts:
        loc=None if p['value_local'] in ('','None') else float(p['value_local'])
        rea=None if p['value_real'] in ('','None') else float(p['value_real'])
        usd=None if p['value_usd'] in ('','None') else float(p['value_usd'])
        rows.append([ym(p['date']),loc,rea,usd])
    for i in range(1,len(rows)-1):
        if rows[i][1]==0 and rows[i-1][1] and rows[i-1][1]>0 and rows[i+1][1] and rows[i+1][1]>0:
            zero_gap.append({'uuid':u,'country':r['country'],'commodity':r['commodity'],'month':rows[i][0],
                             'prev':rows[i-1][1],'next':rows[i+1][1]})
            rows[i][1]=None; rows[i][2]=None; rows[i][3]=None
    md_end=max(ym(p['end_date']) for p in idx['periodicity'])
    md_start=min(ym(p['start_date']) for p in idx['periodicity'])
    if md_end!=rows[-1][0] or md_start!=rows[0][0]:
        mism.append({'uuid':u,'country':r['country'],'commodity':r['commodity'],'market':r['market'],
                     'meta':[md_start,md_end],'data':[rows[0][0],rows[-1][0]]})
    run=1; best=(0,None)
    for i in range(1,len(rows)):
        if rows[i][1] is not None and rows[i][1]==rows[i-1][1]:
            run+=1
            if run>best[0]: best=(run,rows[i][0])
        else: run=1
    if best[0]>=18:
        construn.append({'uuid':u,'country':r['country'],'commodity':r['commodity'],'market':r['market'],'run':best[0],'end_month':best[1]})
    series_out.append({
      'id':len(series_out),'u':u,'c':r['iso3'],'m':r['market'],'mt':r['market_type'],'ad':r['admin_unit'],
      'cm':r['commodity'],'pt':r['price_type'],'cur':r['currency'],'un':r['unit'],
      'cv':conv_used,'cv0':conv,'src':r['source_name'],'su':r['source_url'],'calc':1 if calc else 0,
      'dom':r['domain'],'p':rows})
print('series',len(series_out),'skipped',len(skipped))

gapreport=[]
for s in series_out:
    ms=[p[0] for p in s['p']]
    have=set(ms)
    a,b=ms[0],ms[-1]
    need=months_between(a,b)
    miss=[]
    cur=a
    while cur<=b:
        if cur not in have: miss.append(cur)
        y,m=divmod(cur,100); m+=1
        if m>12: y+=1; m=1
        cur=y*100+m
    if miss:
        longest=1; cur_run=1
        for i in range(1,len(miss)):
            y1,m1=divmod(miss[i-1],100)
            nxt=y1*100+m1+1 if m1<12 else (y1+1)*100+1
            cur_run = cur_run+1 if miss[i]==nxt else 1
            longest=max(longest,cur_run)
        gapreport.append({'id':s['id'],'c':s['c'],'m':s['m'],'cm':s['cm'],'have':len(ms),'need':need,'missing':len(miss),'longest':longest,'first':a,'last':b})
print('series with gaps',len(gapreport),'missing months total',sum(g['missing'] for g in gapreport))

dq('Published zero between two positive values','fixed',zero_gap,len(zero_gap))
dq('Unit conversion factor inconsistent with the unit label','fixed',conv_fix,len(conv_fix))
dq('Series metadata dates disagree with datapoints','noted',mism,len(mism))
dq('Constant value runs of 18+ months','noted',construn,len(construn))
dq('No deflated (real) prices in this source','noted',
   ['Somalia','Syrian Arab Republic','Yemen','INTERNATIONAL PRICES'],None)
dq('Unit label that cannot be converted to kg','noted',[{'country':'Chad','unit':'Coro','series':24}],24)

snap={
 'meta':{
   'title_en':'FAO GIEWS food price and early-warning data (FPMA Tool)',
   'title_ar':'أسعار الغذاء والإنذار المبكر — أداة FPMA التابعة لنظام GIEWS بمنظمة الأغذية والزراعة',
   'source_page':'https://www.fao.org/giews/food-prices/tool/public/',
   'source_landing':'https://fpma.fao.org/giews/fpmat4/',
   'api_series':'https://fpma.fao.org/giews/v4/global/price_module/api/v1/FpmaSerieDomestic/?limit=5000',
   'api_series_intl':'https://fpma.fao.org/giews/v4/global/price_module/api/v1/FpmaSerieInternational/?limit=5000',
   'api_prices':'https://fpma.fao.org/giews/v4/global/price_module/api/v1/FpmaSeriePrice/?uuid__in=<uuid,...>&periodicity=monthly',
   'retrieved':'2026-12-26',
   'retrieved_note_en':'All series and prices pulled on 26 December 2026 between 20:39 and 20:42 EET.',
   'retrieved_note_ar':'جميع السلاسل والأسعار سُحبت في 26 ديسمبر 2026 بين الساعة 20:39 و20:42 بتوقيت القاهرة.',
   'series_total_api':4935,'series_domestic_api':4845,'series_international_api':90,
   'series_in_snapshot':len(series_out),
   'points':sum(len(s['p']) for s in series_out),
   'latest_month':max(s['p'][-1][0] for s in series_out),
   'earliest_month':min(s['p'][0][0] for s in series_out),
   'licence_en':'CC BY-NC-SA 4.0 (Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International)',
   'licence_ar':'CC BY-NC-SA 4.0 (نسب المصنف - غير تجاري - الترخيص بالمثل 4.0 دولي)',
 },
 'commodity_ar':AR_COMMODITY,
 'quality':{'checks':DQ,'gap_series':len(gapreport),'gap_months':sum(g['missing'] for g in gapreport)},
 'countries':[{'i':c[0],'en':c[1],'ar':c[2],'tier':c[3],'ren':c[4],'rar':c[5]} for c in COUNTRIES],
 'series':series_out,
}
json.dump(snap,open(B+'snapshot.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump({'quality':DQ,'gaps':gapreport},open(B+'quality.json','w'),ensure_ascii=False,separators=(',',':'))
print('snapshot bytes',os.path.getsize(B+'snapshot.json'))
print('conv fixes',len(conv_fix),'zero gaps',len(zero_gap),'meta mismatch',len(mism),'const runs',len(construn))
