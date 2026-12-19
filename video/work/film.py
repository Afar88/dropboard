"""Filming driver: records display :0 while driving the dropboard demo in the browser."""
import json, urllib.request, websocket, time, subprocess, sys, os

OUT = os.path.expanduser("~/repos/dropboard/video/work")
DISPLAY = ":0"

def get_ws(url_substr):
    ts = json.load(urllib.request.urlopen('http://localhost:29229/json/list', timeout=8))
    page = [t for t in ts if t.get('type') == 'page' and url_substr in t.get('url', '')]
    if not page:
        raise RuntimeError(f"no tab for {url_substr}")
    return websocket.create_connection(page[0]['webSocketDebuggerUrl'], timeout=25, suppress_origin=True)

class Tab:
    def __init__(self, ws):
        self.ws = ws; self.mid = 0
    def send(self, method, params):
        self.mid += 1
        mid = self.mid
        self.ws.send(json.dumps({'id': mid, 'method': method, 'params': params}))
        while True:
            m = json.loads(self.ws.recv())
            if m.get('id') == mid:
                return m.get('result', {})
    def ev(self, expr):
        r = self.send('Runtime.evaluate', {'expression': expr, 'returnByValue': True, 'awaitPromise': True})
        return r.get('result', {}).get('value')
    def click_text(self, text, exact=True):
        rect = self.ev("""
(() => {
  const els = Array.from(document.querySelectorAll('button, a, [role=button], *')).filter(e => e.children.length === 0 && (e.innerText||'').trim() === %s && e.offsetParent);
  if (!els.length) return null;
  const r = els[0].getBoundingClientRect();
  return {x: r.x + r.width/2, y: r.y + r.height/2};
})()
""" % json.dumps(text))
        if not rect:
            return False
        self.send('Input.dispatchMouseEvent', {'type': 'mouseMoved', 'x': rect['x'], 'y': rect['y']})
        time.sleep(0.2)
        self.send('Input.dispatchMouseEvent', {'type': 'mousePressed', 'x': rect['x'], 'y': rect['y'], 'button': 'left', 'clickCount': 1})
        self.send('Input.dispatchMouseEvent', {'type': 'mouseReleased', 'x': rect['x'], 'y': rect['y'], 'button': 'left', 'clickCount': 1})
        return True
    def type_text(self, text):
        for ch in text:
            self.send('Input.dispatchKeyEvent', {'type': 'char', 'text': ch})
            time.sleep(0.02)
    def key(self, key, code, keycode):
        self.send('Input.dispatchKeyEvent', {'type': 'keyDown', 'key': key, 'code': code, 'windowsVirtualKeyCode': keycode})
        self.send('Input.dispatchKeyEvent', {'type': 'keyUp', 'key': key, 'code': code, 'windowsVirtualKeyCode': keycode})

def start_rec(name):
    path = os.path.join(OUT, name)
    proc = subprocess.Popen([
        'ffmpeg', '-v', 'error', '-f', 'x11grab', '-draw_mouse', '1', '-video_size', '2560x1920',
        '-framerate', '30', '-i', DISPLAY, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-y', path
    ], stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return proc, path

def stop_rec(proc):
    try:
        proc.stdin.write(b'q')
        proc.stdin.flush()
        proc.wait(timeout=10)
    except Exception:
        proc.kill()
