"""Measure decoded light and PCM, without deriving either result from the cue log."""
from pathlib import Path
import json, os, re, subprocess as sp, sys
import numpy as np

out = Path(os.environ['O'])
def read(*args):
    return sp.check_output(['ffmpeg','-v','error','-nostdin',*map(str,args),'-'])

def flashes(file, first, count):
    raw = read('-ss',first/60,'-i',file,'-frames:v',count,'-vf','scale=160:90,format=gray','-f','rawvideo')
    frames = np.frombuffer(raw,np.uint8).reshape(count,90,160)
    delta = np.diff(frames[:,:68].astype(float).mean((1,2)))
    assert delta.max()>4, delta.max()
    return first+1+int(delta.argmax())

def onset(a, start, stop):
    # Second difference favors the high partials above the fixed pulse.
    k = np.abs(np.diff(a[start:stop,0],n=2))
    return start+2+int(k.argmax())

def controls():
    logs = []
    measurements = []
    for base,name,expected in [('base','original',180),('final','pinned',192)]:
        log = np.loadtxt(out/(base+'.csv'),delimiter=',')
        assert log.shape==(2880,7)
        logs.append(log)
        samples = np.fromfile(out/(base+'.raw'),dtype='<f4').reshape(-1,2)
        assert len(samples)==2304000
        strike = onset(samples,120000,170000)
        glint = 120 + flashes(out/(name+'.mov'),0,120)
        assert glint==expected and strike==800*expected, (strike,glint)
        assert log[glint,6]==1
        measurements.append(dict(frame=glint,sample=strike))
    assert np.array_equal(logs[0][:,:3],logs[1][:,:3])
    assert np.array_equal(logs[0][300:],logs[1][300:])
    return measurements

def delivery(file):
    info = json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',file]))
    v,a = info['streams'][:2]
    assert int(v['nb_frames'])==2880 and v['avg_frame_rate']=='60/1'
    assert a['channels']==2 and int(a['sample_rate'])==48000
    audio = np.frombuffer(read('-i',file,'-vn','-f','f32le'),'<f4').reshape(-1,2)
    assert abs(len(audio)-2304000)<1024
    events=[]
    for expected in (192,2220,2352):
        glint = flashes(file,expected-14,28)
        sample = onset(audio,expected*800-2400,expected*800+2400)
        events.append(dict(frame=glint,sample=sample,offsetSamples=sample-800*glint))
        assert glint==expected and abs(sample-800*glint)<400,events
    report=sp.run(['ffmpeg','-hide_banner','-i',file,'-vn','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,check=True).stderr.split('Summary:')[-1]
    loudness=float(re.search(r'I:\s*([-\d.]+) LUFS',report)[1])
    peak=float(re.search(r'Peak:\s*([-\d.]+) dBFS',report)[1])
    assert -15.5<=loudness<=-12.5 and peak<=-1,report
    mono=audio.mean(axis=1)
    return dict(events=events,lufs=loudness,dbtp=peak,width=v['width'],height=v['height'],audioFrames=len(audio),
                correlation=round(float(np.corrcoef(audio.T)[0,1]),4),
                monoLossDb=round(float(10*np.log10(np.mean(mono**2)/np.mean(audio**2))),3))
if __name__=='__main__':
    print(json.dumps(controls() if len(sys.argv)==1 else delivery(Path(sys.argv[1])),indent=2))
