"""Emit public measurements only. Never copy a raw Git record or browser payload."""
from pathlib import Path
import hashlib
import json
import os

out = Path(os.environ["O"])
def load(name):
    return json.loads((out/(name+".json")).read_text())
def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream,'sha256').hexdigest()

mesh=load('mesh')
inputs=load('input')
rev=mesh['revision']
assert rev['sha']=='b9e1bd0beefcb8c6a4eb310b8b9b375e95193136'
labels=['timing','Isolate 1-Hop Slice','Matrix','Source','timing','strike','Slice Commits (Diff)','b9e1bd0']
clicks=[row[1:3] for row in inputs['events'] if row[0]=='pointerdown']
assert len(clicks)==len(labels)
files=[out/name for name in ['Twelve-Frames-4K60.mov','Twelve-Frames.wav','darkmatter-v5.0.0.mp4',
                             'darkmatter-v5.0.0.webp','darkmatter-v5.0.0-mobile.webp','darkmatter-v5.0.0.vtt']]
doc={
    'title':'Twelve Frames',
    'product':'Darkmatter v5.0.0 prerelease',
    'durationSeconds':48,'frames':2880,'fps':60,'sampleRateHz':48000,
    'bpm':120,'bars':24,'samplesPerBeat':24000,
    'source':{
        'before':rev['parent_sha'],'after':rev['sha'],'tree':rev['tree_sha'],
        'change':'timing/cue.mjs, strike from 180 to 192',
        'basis':'Source-only Git history projected from two Decapod-checkpointed production revisions. The Desktop source clock shows observed code. Its governance clock is unlinked.',
        'imports':[[e['from'],e['to']] for e in mesh['edges']],
        'matrix':'timing one-hop slice, camera and note rows in the timing provider column'
    },
    'input':{'viewport':inputs['viewport'],'deviceScale':inputs['scale'],
             'clicks':[dict(target=target,xy=xy) for target,xy in zip(labels,clicks)]},
    'room':'Cinematic visualization. The v5 application supplied the mesh, selection, Matrix and source views.',
    'comparison':load('controls'),
    'method':'Largest positive decoded brightness change and largest absolute PCM second difference in isolated windows. Beat times and editorial cut list stayed fixed.',
    'master':load('master'),'web':load('delivery'),
    'sha256':{path.name:digest(path) for path in files}
}
assert doc['comparison']==[dict(frame=180,sample=144000),dict(frame=192,sample=153600)]
assert doc['master']['width']==3840 and doc['web']['width']==1920
(out/'darkmatter-v5.0.0-evidence.json').write_text(json.dumps(doc,indent=2)+'\n')
