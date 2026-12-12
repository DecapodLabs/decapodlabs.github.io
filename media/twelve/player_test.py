"""Exercise the staged site on loopback, including media events. Run at the site root."""
import json
import os
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

class Local(SimpleHTTPRequestHandler):
    def do_GET(self):
        try:
            if not self.path.endswith('.mp4') or 'Range' not in self.headers:
                return super().do_GET()
            path = Path(self.translate_path(self.path))
            total = path.stat().st_size
            start,end = self.headers['Range'].split('=')[1].split('-')
            start,end = int(start),min(int(end) if end else total-1,total-1)
            self.send_response(206)
            self.send_header('Content-Type','video/mp4')
            self.send_header('Accept-Ranges','bytes')
            self.send_header('Content-Range',f'bytes {start}-{end}/{total}')
            self.send_header('Content-Length',str(end-start+1))
            self.end_headers()
            with path.open('rb') as f:
                f.seek(start)
                while start<=end:
                    data=f.read(min(end-start+1,65536))
                    if not data: break
                    self.wfile.write(data)
                    start+=len(data)
        except (ConnectionResetError,BrokenPipeError):
            pass

    def log_message(self,*args):
        pass

with ThreadingHTTPServer(('127.0.0.1',0),Local) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader'])
    for width,height in [(1440,900),(390,844)]:
        page=browser.new_page(viewport={'width':width,'height':height},is_mobile=width<600,has_touch=width<600)
        page.set_default_timeout(20000)
        requests=[]
        page.on('request',lambda r: requests.append(r.url))
        page.on('pageerror',lambda e: print(e,flush=True))
        page.goto(os.getenv('FILM_SITE') or 'http://127.0.0.1:%d/' % server.server_port)
        assert not any('darkmatter-v5.0.0-chapter-two.mp4' in url for url in requests)
        meta=json.loads(page.locator('script[type="application/ld+json"]').first.text_content())
        assert [i['@id'].split('#')[-1] for i in meta['@graph'] if i['@type']=='VideoObject'][:3]==['darkmatter-film','intro-film','two-agents-film']
        page.locator('.hero-film-link').click()
        assert page.url.endswith('#darkmatter-film')
        page.wait_for_timeout(750)
        vid=page.locator('#darkmatterVideo')
        assert page.locator('#darkmatterHeading').inner_text()=='Darkmatter'
        assert vid.get_attribute('title')=='Darkmatter'
        embed='https://www.youtube-nocookie.com/embed/W18x8oClXEk'
        assert vid.get_attribute('src').split('?')[0]==embed
        feature=next(i for i in meta['@graph'] if i['@type']=='VideoObject')
        assert feature['name']=='Darkmatter' and feature['embedUrl']==embed
        assert page.locator('#darkmatter-film .film-premiere-inner > #systemPlayer:last-child > iframe:only-child').count()==1
        assert page.locator('#darkmatter-film').inner_text().strip()=='Darkmatter'
        assert vid.bounding_box()['width']<=width
        assert vid.bounding_box()['height']>=200
        frame=vid.element_handle().content_frame()
        frame.wait_for_selector('#movie_player')
        page.screenshot(path=Path(os.environ['O'])/f'youtube-{width}.png')
        play=frame.get_by_role('button',name='Play video',exact=True).first
        if width>600:
            play.focus()
            play.press('Enter')
        else:
            play.tap()
        player=frame.locator('video').first
        player.wait_for(state="attached")
        for _ in range(100):
            if player.evaluate('v=>v.currentTime > 0.1 && !v.paused'): break
            page.wait_for_timeout(150)
        else: raise AssertionError(frame.locator('body').inner_text()[:260])
        assert player.evaluate('v=>Math.abs(v.duration - 95) < 1')
        player.evaluate('v=>v.pause()')
        for section,ident in [('film','filmVideo'),('two-agents-film','twoAgentsVideo')]:
            page.evaluate('s=>location.hash=s',section)
            page.locator('#'+section+' button.homepage-film-play').click()
            page.wait_for_function('id=>!document.getElementById(id).paused',arg=ident)
        page.wait_for_function('filmVideo.paused')
        print(width,'passed',flush=True)
        page.close()
    browser.close()
    server.shutdown()
