# -*- coding: utf-8 -*-
"""Independent recomputation of figures from the RAW FAO API responses.
Shares no code with the app: it reads the raw JSON chunks directly and
implements its own arithmetic. Output: expected.json"""
import json,glob,os,math,collections

RAW='/tmp/giews/chunks/'
IDX={}
for r in json.load(open('/tmp/giews/series_index.json')):
    IDX[r['uuid']]=r

# raw prices: uuid -> {yyyymm: (local, real, usd)}
PX=collections.defaultdict(dict)
for fp in sorted(glob.glob(RAW+'*.json')):
    d=json.load(open(fp))
    for res in d['results']:
        u=res['uuid']
        for p in res['datapoints']:
            y,m,_=p['date'].split('-')
            PX[u][int(y)*100+int(m)]=(p.get('price_value'),p.get('price_value_real'),p.get('price_value_dollar'))

def series_of(iso,cm,market=None):
    cands=[r for r in IDX.values() if r['iso3_country_code']==iso and r['commodity_name']==cm]
    if market: cands=[r for r in cands if r['market_name']==market]
    if not cands: return None
    cands.sort(key=lambda r:(0 if r['market_name']=='National Average' else 1,
                             -len(PX[r['uuid']])))
    return cands[0]

def addm(ym,k):
    y,m=divmod(ym,100); m+=k
    while m>12: m-=12; y+=1
    while m<1: m+=12; y-=1
    return y*100+m

def last(px,idx):
    ks=[k for k in px if px[k][idx] is not None]
    return max(ks) if ks else None

def value(px,ym,idx):
    v=px.get(ym)
    if not v: return None
    return v[idx]

def pct(a,b):
    if a in (None,0) or b is None: return None
    return (b/a-1)*100

checks=[]

def change_check(iso,cm,months,label):
    r=series_of(iso,cm)
    if not r: return
    px=PX[r['uuid']]
    idx=1 if any(v[1] is not None for v in px.values()) else 0
    end=last(px,idx)
    if end is None: return
    start=addm(end,-months)
    v0,v1=value(px,start,idx),value(px,end,idx)
    if v0 is None or v1 is None: return
    checks.append({'label':label,'iso':iso,'cm':cm,'kind':'change','months':months,
                   'field':'real' if idx==1 else 'local',
                   'expected':round(pct(v0,v1),6),
                   'working':'%s -> %s : %s -> %s'%(start,end,v0,v1)})

def anomaly_check(iso,cm,label):
    r=series_of(iso,cm)
    if not r: return
    px=PX[r['uuid']]
    idx=1 if any(v[1] is not None for v in px.values()) else 0
    end=last(px,idx)
    if end is None: return
    m=end%100; vals=[]
    for y in range(end//100-1,end//100-6,-1):
        v=value(px,y*100+m,idx)
        if v is not None: vals.append(v)
    if len(vals)<3: return
    avg=sum(vals)/len(vals)
    checks.append({'label':label,'iso':iso,'cm':cm,'kind':'anomaly','months':0,
                   'field':'real' if idx==1 else 'local',
                   'expected':round(pct(avg,value(px,end,idx)),6),
                   'working':'end %s value %s vs mean %s of %s'%(end,value(px,end,idx),avg,vals)})

def cv_check(iso,cm,label):
    r=series_of(iso,cm)
    if not r: return
    px=PX[r['uuid']]
    idx=1 if any(v[1] is not None for v in px.values()) else 0
    end=last(px,idx)
    if end is None: return
    vals=[value(px,addm(end,-k),idx) for k in range(0,60)]
    vals=[v for v in vals if v is not None]
    if len(vals)<24: return
    mu=sum(vals)/len(vals)
    sd=math.sqrt(sum((v- mu)**2 for v in vals)/(len(vals)-1))
    checks.append({'label':label,'iso':iso,'cm':cm,'kind':'volatility','months':0,'field':'real' if idx==1 else 'local',
                   'expected':round(sd/mu*100,6),'working':'n=%d mean=%s sd=%s'%(len(vals),mu,sd)})

def gap_check(iso,cm,label):
    r=series_of(iso,cm)
    if not r: return
    px=PX[r['uuid']]
    ks=sorted(px.keys()); a,b=ks[0],ks[-1]
    n=0; cur=a
    while cur<=b:
        if cur not in px: n+=1
        cur=addm(cur,1)
    total=(b//100-a//100)*12+(b%100-a%100)+1
    checks.append({'label':label,'iso':iso,'cm':cm,'kind':'gap','months':0,'field':'local',
                   'expected':round(n/total*100,6),'working':'missing %d of %d'%(n,total)})

# --- 30+ independent figures
change_check('EGY','Wheat (flour)',12,'EGY wheat flour 12m real')
change_check('EGY','Wheat (flour)',60,'EGY wheat flour 60m real')
change_check('EGY','Rice (unpackaged)',12,'EGY rice 12m real')
change_check('EGY','Sugar',12,'EGY sugar 12m real')
change_check('EGY','Onions',12,'EGY onions 12m real')
change_check('EGY','Potatoes',12,'EGY potatoes 12m real')
change_check('EGY','Beef meat',12,'EGY beef 12m real')
change_check('EGY','Rice (packaged)',60,'EGY packaged rice 60m real')
change_check('SAU','Wheat (flour, white)',12,'SAU wheat flour 12m')
change_check('JOR','Wheat (flour)',12,'JOR wheat flour 12m')
change_check('LBN','Rice (Egyptian, imported)',12,'LBN rice 12m')
change_check('YEM','Wheat (flour, imported)',12,'YEM wheat flour 12m')
change_check('SDN','Sorghum',12,'SDN sorghum 12m')
change_check('ETH','Wheat (white)',12,'ETH wheat 12m')
change_check('TCD','Millet',12,'TCD millet 12m')
change_check('ZAF','Maize (white)',12,'ZAF maize 12m')
change_check('TUR','Wheat (flour)',12,'TUR wheat flour 12m')
change_check('KEN','Maize (white)',12,'KEN maize 12m')
change_check('SYR','Wheat (flour, imported)',12,'SYR wheat flour 12m (nominal)')
change_check('SOM','Sorghum (red)',12,'SOM sorghum 12m (nominal)')
anomaly_check('EGY','Wheat (flour)','EGY wheat flour anomaly')
anomaly_check('EGY','Tomatoes','EGY tomatoes anomaly')
anomaly_check('SAU','Sugar','SAU sugar anomaly')
anomaly_check('JOR','Rice (Imported)','JOR rice anomaly')
anomaly_check('SDN','Millet','SDN millet anomaly')
anomaly_check('ETH','Teff (mixed)','ETH teff anomaly')
cv_check('EGY','Wheat (flour)','EGY wheat flour CV60')
cv_check('EGY','Beef meat','EGY beef CV60')
cv_check('ZAF','Bread (white)','ZAF bread CV60')
gap_check('EGY','Wheat (flour)','EGY wheat flour gap share')


# --- benchmark ratio, computed independently
def usd_per_kg(px,ym,conv):
    v=px.get(ym)
    if not v or v[2] is None or conv is None: return None
    return v[2]*conv
def conv_of(r):
    u=r['measure_unit_label']; c=r.get('conversion_factor')
    try: c=float(c)
    except: c=None
    return c
def bench_check(iso,cm,bench_name,label):
    r=series_of(iso,cm); b=series_of('IPS',bench_name)
    if not r or not b: return
    cr, cb = conv_of(r), conv_of(b)
    pxr, pxb = PX[r['uuid']], PX[b['uuid']]
    end=last(pxr,2)
    if end is None: return
    d=usd_per_kg(pxr,end,cr)
    bv=usd_per_kg(pxb,end,cb)
    if bv is None:
        e2=last(pxb,2); bv=usd_per_kg(pxb,e2,cb) if e2 else None
        if bv is None: return
    checks.append({'label':label,'iso':iso,'cm':cm,'kind':'benchmark','months':0,'field':'usd',
                   'expected':round(d/bv,6),'working':'domestic %.4f usd/kg / bench %.4f = %.4f'%(d,bv,d/bv)})
bench_check('EGY','Wheat (flour)','Wheat (US No. 2, Hard Red Winter)','EGY wheat flour vs benchmark')
bench_check('EGY','Rice (unpackaged)','Rice (5% broken, long grain white, f.o.b., f.c.l.)','EGY rice vs benchmark')
bench_check('ZAF','Maize (white)','Maize (US No. 2, Yellow)','ZAF maize vs benchmark')
bench_check('JOR','Wheat (flour)','Wheat (US No. 2, Hard Red Winter)','JOR wheat flour vs benchmark')
bench_check('SAU','Rice (Basmati, White Indian)','Rice (5% broken, long grain white, f.o.b., f.c.l.)','SAU basmati rice vs benchmark')

# --- Egypt basket (independent implementation)
BASK=[('Wheat (flour)',15),('Rice (unpackaged)',5),('Sugar',3),('Milk',8),('Eggs',30),
      ('Potatoes',5),('Onions',4),('Tomatoes',4),('Chicken',4)]
bs=[(series_of('EGY',c),q) for c,q in BASK]
bs=[(r,q) for r,q in bs if r]
common=None
for r,q in bs:
    ks=set(k for k in PX[r['uuid']] if PX[r['uuid']][k][0] is not None)
    common = ks if common is None else (common & ks)
months=sorted(common)
cost={m:sum(PX[r['uuid']][m][0]*q for r,q in bs) for m in months}
lastm=months[-1]; prev=months[-13]
checks.append({'label':'Egypt basket cost, latest month','iso':'EGY','cm':'BASKET','kind':'basket','months':0,'field':'local',
               'expected':round(cost[lastm],4),'working':'%d items, month %d'%(len(bs),lastm)})
checks.append({'label':'Egypt basket cost, 12 months earlier','iso':'EGY','cm':'BASKET','kind':'basket_prev','months':0,'field':'local',
               'expected':round(cost[prev],4),'working':'month %d'%prev})

# --- data-quality specific figures
r=series_of('IPS','Rice (25% broken)','India')
if r:
    px=PX[r['uuid']]
    checks.append({'label':'India rice April 2024 published value','iso':'IPS','cm':'Rice (25% broken)','kind':'zero','months':0,'field':'local',
                   'expected':px[202404][0],'working':'raw value at 202404'})
lb=series_of('LBN','Rice (Egyptian, imported)')
if lb:
    px=PX[lb['uuid']]; e=last(px,2)
    checks.append({'label':'Lebanon 900g per-kg factor effect','iso':'LBN','cm':'Rice (Egyptian, imported)','kind':'convfix','months':0,'field':'usd',
                   'expected':round((1-0.9/(1/0.9))*100,6),'working':'1 - 0.9/1.1111'})

out={'checks':checks,'count':len(checks)}
json.dump(out,open('.','w'),ensure_ascii=False,indent=1)
print('independent checks:',len(checks))
for c in checks[:6]: print(' ',c['label'],c['expected'])
