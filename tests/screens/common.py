# Shared by every screen test: a phone sized browser against tests/server.mjs. Only made up people and amounts.
import json,os,re,sys,tempfile,time,urllib.parse
from playwright.sync_api import sync_playwright
U='http://localhost:'+os.environ.get('PORT','8123'); OUT=os.environ.get('OUT') or tempfile.mkdtemp(); HERE=os.path.dirname(os.path.abspath(__file__))
VER=re.search(r"VERSION = '([^']+)'",open(HERE+'/../../js/app.js').read())[1]; errs=[]
def ctx(b,w=402,h=874,touch=True,**k):
    c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,device_scale_factor=1.5,timezone_id='Asia/Kolkata',accept_downloads=True,**k); g=c.new_page()
    g.on('pageerror',lambda e:errs.append('PAGE '+str(e))); g.on('console',lambda m:errs.append('CON '+m.text) if m.type=='error' else None); g.set_default_timeout(5000); return c,g
def J(g,p): return json.loads(g.request.get(U+p).text())
def code(g,to): return [m['code'] for m in J(g,'/_mail') if m['to']==to][-1]
def tools(g):
    act=lambda a,v=None:g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).last.click()
    return act,(lambda t:g.locator(f'[data-to="{t}"]').click()),(lambda n,v:g.fill(f'#auth [name={n}]',v)),(lambda ms=300:g.wait_for_timeout(ms)),(lambda:g.locator('#auth .btn:not([type=button])').click())
