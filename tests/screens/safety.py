from common import *
import time,json
with sync_playwright() as p:
    b=p.chromium.launch(); c,g=ctx(b); hits=[]; g.on('console',lambda m:hits.append(m.text[:140]) if 'Content Security' in m.text else None)
    g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); w=lambda ms=250:g.wait_for_timeout(ms); w()
    g.evaluate("""async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');const X='"><img src=x class=pwn>\\'`<b class=pwn>',T=C.today(),s=(t,d,i)=>St.save(t,d,i);
    await s('grp',{name:X,kind:'bank',o:99},'gx');await s('acc',{grp:'gx',name:X,desc:X,o:1},'ax');await s('acc',{grp:'grp_card',name:X,settle:5,pay:X,limit:X,bill:'ax',o:1},'cx');await s('acc',{grp:'grp_person',name:X,desc:X,o:1,emi:[{id:'e1',name:X,a:10000,n:5,done:1,paid:1,acc:'cx',start:T,first:T,d1:T,from:T,next:T,date:T}]},'px');
    await s('cat',{k:'ex',name:X,icon:X,o:1},'kx');await s('tag',{name:X,o:1},'tx1');await s('cur',{code:X,symbol:X,rate:80},'ux');await s('memo',{title:X,text:X,date:T,col:X},'mx');await s('bill',{name:X,a:5000,day:5,ev:1,start:T.slice(0,7),cat:'kx',acc:'ax'},'bx');await s('bud',{cat:'kx',a:5000},'bud_kx');
    await s('bmk',{k:'ex',a:500,acc:'ax',cat:'kx',note:X,o:1},'bk');await s('rep',{sub:1,start:C.addDays(T,2),freq:'m1',tpl:{k:'ex',a:500,acc:'ax',cat:'kx',note:X}},'rx');await s('rep',{start:C.addDays(T,2),freq:'m1',tpl:{k:'ex',a:500,acc:'ax',cat:'kx',note:X}},'ry');
    for(const k of ['ex','in','tr','adj'])await s('tx',{k,a:700,date:T,acc:k==='tr'?'cx':'ax',to:'px',cat:'kx',note:X,desc:X,client:X,tags:['tx1'],cur:X,time:X,wk:1,c:1});await s('tx',{k:'tr',dep:1,a:900,date:T,acc:'ax',to:'acc_dep',note:X},'dp_x')}"""); w(700)
    names=g.evaluate("async()=>Object.keys((await import('/js/pages.js')).P)"); bad=[]
    def chk(n):
        k=g.evaluate("document.querySelectorAll('.pwn,img[src=x]').length"); 
        if k: bad.append((n,k))
    for t in ('trans','stats','accs','more'): g.evaluate("t=>document.querySelector(`[data-a=tab][data-v=${t}]`).click()",t); w(); chk(t)
    g.evaluate("document.querySelector('[data-a=tab][data-v=trans]').click()"); w()
    for s in ('cal','month','sum','memo'): g.evaluate("s=>document.querySelector(`[data-a=sub][data-v=${s}]`).click()",s); w(); chk(s)
    n=0
    for nm in names:
        if nm in ('workTotals','list','setup','choose','excel','importX','passcode'): continue
        for arg in ({'account':['ax','cx','px'],'sub':['rx'],'deposit':['dp_x'],'depBack':['dp_x'],'accForm':['ax','cx'],'accDel':['ax'],'memo':['mx'],'day':['T'],'catStat':['kx']}.get(nm,[None])):
            try: g.evaluate("async([n,a])=>{const {P}=await import('/js/pages.js'),C=await import('/js/core.js');if(a==='T')a=C.today();n==='catStat'?P.catStat(a,'m',C.today(),'ex'):P[n](a)}",[nm,arg]); w(300); chk(nm+str(arg)); n+=1
            except Exception as e: print('skip',nm,str(e)[:70])
            g.goto(U); g.wait_for_selector('#app:not([hidden])'); w(450)
            if g.locator('#over').inner_text(): chk('popup')
    print('pages',n,'injected:',bad,hits[:3]); assert n>40 and not bad and not hits
    # broken record
    g.evaluate("""async()=>{const St=await import('/js/store.js');await St.save('tx',{k:'zz',a:'abc'},'broken1');await St.save('tx',{k:'ex',a:null,date:null,acc:'nope'},'broken2')}"""); 
    for t in ('trans','stats','accs'): g.evaluate("t=>document.querySelector(`[data-a=tab][data-v=${t}]`).click()",t); w(); assert len(g.inner_text('#main'))>60,t
    g.reload(); w(900); assert len(g.inner_text('#main'))>60 and not errs,errs
    # big data
    c2,h=ctx(b); h.goto(U); h.locator('[data-to=guest]').click(); h.locator('#over .op').last.click(); h.wait_for_timeout(300)
    h.evaluate("""async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');const r=[];for(let i=0;i<5000;i++)r.push({id:'t'+i,t:'tx',d:{k:i%9?'ex':'in',a:1000+i,acc:i%3?'acc_bank':'acc_card',cat:i%9?'cat_ex'+i%12:'cat_in0',date:C.addDays(C.today(),-(i%900)),note:'Entry '+i,c:i}});await St.write(r)}"""); h.wait_for_timeout(800)
    t=time.time(); h.reload(); h.wait_for_selector('#main .tx'); ms=round((time.time()-t)*1000); print('5000 entries: open',ms,'ms'); assert ms<4000
    for name,js in (('home','[data-a=tab][data-v=trans]'),('stats','[data-a=tab][data-v=stats]'),('accounts','[data-a=tab][data-v=accs]'),('more','[data-a=tab][data-v=more]')): print(name,h.evaluate("s=>{const t=performance.now();document.querySelector(s).click();document.body.offsetHeight;return Math.round(performance.now()-t)}",js),'ms')
    print('balances',h.evaluate("async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');const t=performance.now();for(let i=0;i<10;i++)C.freeMoney(St.S);return Math.round((performance.now()-t)/10)}"),'ms; search',h.evaluate("async()=>{const {P}=await import('/js/pages.js');P.search();const i=document.querySelector('.page input');const t=performance.now();i.value='entry';i.dispatchEvent(new Event('input',{bubbles:true}));document.body.offsetHeight;return Math.round(performance.now()-t)}"),'ms')
    # offline
    c3=b.new_context(viewport={'width':402,'height':874}); o=c3.new_page(); o.goto(U); o.locator('[data-to=guest]').click(); o.locator('#over .op').last.click(); o.wait_for_timeout(2500); o.reload(); o.wait_for_timeout(800); c3.set_offline(True); o.reload(); o.wait_for_timeout(900); assert 'Daily' in o.inner_text('#main')
    # big text
    z,q=ctx(b); q.goto(U); q.locator('[data-to=guest]').click(); q.locator('#over .op').last.click(); q.wait_for_timeout(300); before=q.evaluate("getComputedStyle(document.querySelector('.tot b')).fontSize"); q.evaluate("document.documentElement.style.fontSize='24px'"); q.wait_for_timeout(200); assert q.evaluate("getComputedStyle(document.querySelector('.tot b')).fontSize")!=before
    # keyboard open: note field and Save at a small height
    q.locator('[data-a=add]').last.click(); q.wait_for_timeout(300); q.evaluate("document.querySelector('.page [data-a=close]')?.click()"); q.set_viewport_size({'width':402,'height':500}); q.wait_for_timeout(200); assert q.evaluate("(()=>{const r=document.querySelector('.page [data-a=save]').getBoundingClientRect();return r.bottom<=innerHeight&&r.top>0})()")
    b.close()
print('ALL OK'); print('errors',errs[:6])
