from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,math
O=Path(os.environ['O'])
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1280,'height':720},device_scale_factor=3)
 p.set_default_timeout(16000)
 p.on('pageerror',lambda e:print(e))
 p.goto('http://127.0.0.1:39217/')
 p.wait_for_selector('#btn-brand')
 p.wait_for_timeout(1800)
 mesh=p.request.get('http://127.0.0.1:39217/api/codebase/v1/mesh').json()
 assert mesh['repository']=='Twelve-Frames',mesh['repository']
 assert mesh["revision"]["sha"]=="b9e1bd0beefcb8c6a4eb310b8b9b375e95193136"
 assert {(e["from"],e["to"]) for e in mesh["edges"]}=={("camera","timing"),("note","timing"),("studio","camera"),("studio","note")}
 (O/'mesh.json').write_text(json.dumps(mesh,indent=2))
 print(mesh.get('revision'),flush=True)
 p.evaluate("""()=>{window.record=[]; for(let e of ['pointermove','pointerdown','pointerup']) document.addEventListener(e,ev=>record.push([ev.type,ev.clientX,ev.clientY,Math.round(ev.timeStamp),ev.target.id]),true)}""")
 positions=[]
 prev=(501,565)
 def snap(n):
  p.wait_for_timeout(890)
  print(n,p.locator('body').inner_text()[:260],flush=True)
  p.screenshot(path=O/(n+'.png'))
  (O/'input.json').write_text(json.dumps(dict(viewport=[1280,720],scale=3,events=p.evaluate('record'),edit=positions),indent=2))
 def move(a,b,xy):
  global prev
  for i in range(a,b+1):
   t=(i-a)/(b-a)
   v=t*t*(3-2*t)
   x=round(prev[0]+v*(xy[0]-prev[0]))
   y=round(prev[1]+v*(xy[1]-prev[1])-11*math.sin(t*math.pi))
   p.mouse.move(x,y)
   positions.append([i,x,y])
  prev=xy
 def choose(el,start,end,label):
  box=el.bounding_box()
  xy=(round(box['x']+box['width']*.5),round(box['y']+box['height']*.5))
  move(start,end,xy)
  snap(label+'Hover')
  p.mouse.click(*xy)
  snap(label)
 snap('live')
 p.locator('#btn-brand').screenshot(path=O/'brand.png')
 move(0,40,(725,432))
 move(41,68,(806,489))
 snap('hover')
 p.mouse.click(*prev)
 snap('picked')
 assert p.get_by_text('Isolate 1-Hop Slice',exact=True).last.is_visible()
 choose(p.get_by_text('Isolate 1-Hop Slice',exact=True).last,960,1022,'near')
 choose(p.get_by_text('Matrix',exact=True).last,1044,1127,'grid3')
 choose(p.get_by_text('Source',exact=True).last,1690,1766,'code')
 choose(p.locator('.source-comp-btn').filter(has_text='timing').last,1770,1809,'cue')
 choose(p.locator('.source-sym-item').filter(has_text='strike').last,1810,1838,'strike')
 choose(p.get_by_text('Slice Commits (Diff)',exact=True).last,1840,1870,'diff')
 if p.locator('.source-diff-btn').count():
  choose(p.locator('.source-diff-btn').last,1871,1890,'history')
 b.close()
