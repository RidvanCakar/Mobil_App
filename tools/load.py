import mido
def load(path, tracks=None):
    m=mido.MidiFile(path); tpb=m.ticks_per_beat; notes=[]
    for ti,t in enumerate(m.tracks):
        if tracks and ti not in tracks: continue
        tick=0; on={}
        for x in t:
            tick+=x.time
            if x.type=='note_on' and x.velocity>0:
                on.setdefault(x.note,[]).append((tick,x.velocity))
            elif x.type in('note_off','note_on') and x.note in on and on[x.note]:
                s,v=on[x.note].pop(0); notes.append(dict(t=s/tpb,d=(tick-s)/tpb,m=x.note,v=v,tr=ti))
    notes.sort(key=lambda n:(n['t'],-n['m'])); return notes
