import os,json,re
A='.'
B='.'
html=open(A+'index.html',encoding='utf-8').read()
css=open(A+'style.css',encoding='utf-8').read()
snap=open(B+'snapshot.json',encoding='utf-8').read()
eng=open(A+'engine.js',encoding='utf-8').read()
sims=open(A+'sims.js',encoding='utf-8').read()
ui=open(A+'ui.js',encoding='utf-8').read()
assert '</script' not in snap.lower(), 'snapshot contains a closing script tag'
html=html.replace('/*__CSS__*/',css)
html=html.replace('/*__SNAPSHOT__*/',snap)
html=html.replace('/*__ENGINE__*/',eng)
html=html.replace('/*__SIMS__*/',sims)
html=html.replace('/*__UI__*/',ui)
out='.'
os.makedirs('.',exist_ok=True)
open(out,'w',encoding='utf-8').write(html)
print('wrote',out,round(os.path.getsize(out)/1048576,2),'MB')
