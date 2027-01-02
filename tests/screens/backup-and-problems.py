from common import *
def shot(g,n): g.wait_for_timeout(350); g.screenshot(path=f'{OUT}/x_{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch(); c,h=ctx(b); a,to,f,w,go=tools(h); K=lambda u:json.loads(h.request.get(U+u).text()); pg=lambda:h.locator('.page').last.inner_text()
    print('timers',K('/_trig')); assert 'autoUpdate' not in K('/_trig')
    h.goto(U); h.wait_for_selector('.abox'); to('login'); f('login','admin@example.com'); f('pw','whatever12'); go(); w(900); go(); w(500); f('code',code(h,'admin@example.com')); f('pw','longpass12'); go(); h.wait_for_selector('#auth [name=username]'); f('username','rohit'); go(); w(1500)
    while h.locator('#over .op').count(): h.locator('#over .op').last.click(); w(500)
    h.wait_for_selector('#app:not([hidden])'); sv=lambda n:h.evaluate("async n=>{const St=await import('/js/store.js'),C=await import('/js/core.js');await St.save('tx',{k:'ex',a:100+n,acc:'acc_cash',cat:'cat_ex0',date:C.today(),c:n});await St.syncNow()}",n)
    me=lambda:h.evaluate("async()=>{const St=await import('/js/store.js');await St.save('tag',{name:'x'+Math.random()});await St.syncNow();await new Promise(r=>setTimeout(r,700));const u=St.user();return [u.bkErr,!!u.bkAt]}")
    sv(1); w(800); h.request.get(U+'/_fail?n=1'); t=K('/_night')['trig']; print('after 1 fail',t,me()); assert 'nightlyMore' in t; r=me(); assert 'tried again' in r[0]; h.reload(); w(1500); assert h.locator('.cu').count()==0
    t=K('/_night')['trig']; r=me(); print('second try',r); assert r==['',True]
    # four failures in a row
    h.request.get(U+'/_skip?s=90000'); sv(2); w(800); h.request.get(U+'/_fail?n=4'); [K('/_night') for _ in range(4)]; r=me(); print('4 fails',r,K('/_trig')); assert 'Tap Back up' in r[0]
    h.reload(); w(2500); assert h.locator('.cu').count()==1 and 'backup did not finish' in h.inner_text('.cu'),h.inner_text('#over'); shot(h,'pop'); h.locator('.cu [data-n]').click(); w(900); assert 'Nightly backup' in pg(); shot(h,'bk'); a('now'); w(1500); r=me(); assert r[0]=='' ,r; h.go_back(); w(); h.reload(); w(2500); assert h.locator('.cu').count()==0
    # problem log: server and device, nothing private
    h.evaluate("()=>{setTimeout(()=>{const o={};o['Kavya 25,000'].x},0);setTimeout(()=>{throw new Error('Bad value \"Secret name\" someone@example.com 12345.67')},0);Promise.reject(new TypeError('Failed to fetch'))}"); w(400)
    a('tab','more'); a('go','problems'); w(900); t=pg(); print(t); assert 'Secret' not in t and 'example.com' not in t and '12345' not in t and 'Kavya' not in t and 'fetch' not in t.lower() and 'backup' in t and '5 times' in t; shot(h,'log'); a('cl'); w(900); assert pg().count('No problems')==2
    h.go_back(); w()
    # closed sign-ups never tell who has an account; self update leaves no timer
    print(h.evaluate("async()=>{const St=await import('/js/store.js');await St.api('aSet',{open:false})}"))
    c2=h.request.post(U+'/api',data=json.dumps({'fn':'signup','arg':{'email':'admin@example.com','name':'A','pw':'a'*64,'ks':'b'*32,'username':'abc'}})).text(); print(c2); assert 'closed' in c2
    assert 'Unknown' not in h.request.post(U+'/api',data=json.dumps({'fn':'aErrs','arg':{}})).text()
    for W,H in ((1440,900),(320,640)): h.set_viewport_size({'width':W,'height':H}); w(); assert h.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print('ALL OK'); b.close()
print('errors',[e for e in errs if 'Secret' not in e and 'Kavya' not in e and 'reading' not in e and 'fetch' not in e][:5])
