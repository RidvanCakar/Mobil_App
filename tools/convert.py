import json
from load import load
EPS=1e-3
def n2m(s):
    N=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
    return N.index(s[:-1])+(int(s[-1])+1)*12

SONGS=[
 dict(id='fur-elise', file='elise', bpm=70, tileBeat=0.5, bar=1.5, pickup=0.5, endNote=('A4',36.5)),
 dict(id='turk-marsi', file='turca', bpm=116, tileBeat=1, bar=2, pickup=1, end=96),
 dict(id='canon', file='canon', bpm=84, tileBeat=1, bar=4, pickup=0, end=96, canonBass=True),
 dict(id='nese', file='ode', bpm=100, tileBeat=1, bar=4, pickup=0, end=64),
 dict(id='prelude', file='prelude', bpm=70, tileBeat=0.5, bar=4, pickup=0, end=76),
]

def build(c):
    ns=load('/tmp/ly/%s.midi'%c['file'])
    if 'endNote' in c:
        name,lim=c['endNote']; m=n2m(name)
        cand=[n for n in ns if n['tr']==1 and n['m']==m and n['t']<=lim]
        last=max(cand,key=lambda n:n['t']); end=last['t']+last['d']
    else: end=c['end']
    ns=[n for n in ns if n['t']<end-EPS]
    if c.get('canonBass'):
        ground=['D3','A2','B2','F#2','G2','D2','G2','A2']
        k=0
        while 16*k<end-EPS:
            for i,g in enumerate(ground):
                t=16*k+2*i
                if t<end-EPS:
                    ns.append(dict(t=t,d=2,m=n2m(g),v=70,tr=2)); ns.append(dict(t=t,d=2,m=n2m(g)-12,v=50,tr=2))
            k+=1
        for s in ['D2','A2','D3','F#3','A3','D4','F#4','D5']:
            ns.append(dict(t=end,d=4,m=n2m(s),v=72,tr=2))
        end+=4
    ns.sort(key=lambda n:(n['t'],-n['m']))
    onsets=sorted({round(n['t'],3) for n in ns})
    starts=[]
    for o in onsets:
        if not starts or o>=starts[-1]+c['tileBeat']-EPS: starts.append(o)
    tiles=[]
    for i,s in enumerate(starts):
        nxt=starts[i+1] if i+1<len(starts) else max(end, s+c['tileBeat'])
        chunk=[n for n in ns if s-EPS<=n['t']<nxt-EPS]
        atOnset=[n for n in chunk if abs(n['t']-s)<EPS]
        b=(s-c['pickup'])/c['bar']
        accent=1 if (abs(b-round(b))<EPS and len(atOnset)>=2) else 0
        notes=[[n['m'],round(n['t']-s,3),round(min(n['d'],8),3),round(n['v']/127,2)] for n in chunk]
        tiles.append([round(s,3),round(nxt-s,3),accent,notes])
    return dict(bpm=c['bpm'],tileBeat=c['tileBeat'],tiles=tiles)

out={}
for c in SONGS:
    d=build(c); out[c['id']]=d
    secs=(d['tiles'][-1][0]+d['tiles'][-1][1])*60/c['bpm']
    print(c['id'],len(d['tiles']),'tiles, %.0fs'%secs,'accents',sum(t[2] for t in d['tiles']), 'notes',sum(len(t[3]) for t in d['tiles']))
js='// Otomatik üretildi: tools/convert.py (Mutopia Project notalarından). Elle düzenleme.\n'
js+='// Her karo: [başlangıç(vuruş), süre(vuruş), vurgu(0/1), [[midi, gecikme, süre, şiddet], ...]]\n'
js+='export const SONG_DATA = '+json.dumps(out,separators=(',',':'))+';\n'
open('/tmp/conv/songData.js','w').write(js)
print(len(js)//1024,'KB')
