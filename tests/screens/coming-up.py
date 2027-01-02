from common import *
import datetime as dt, urllib.parse as up
def shot(g,n): g.wait_for_timeout(350); g.screenshot(path=f'{OUT}/s_{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch(); c,g=ctx(b); act,to,fill,w,go=tools(g); now=dt.datetime(2027,1,17,9,0)
    g.clock.install(time=dt.datetime(2027,1,10,7,0)); g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); w()
    fl=lambda n,v:g.fill('#f_'+n,v); ok=lambda:(g.locator('#over form .btn:not(.o)').click(),w())
    def jump(m,d): g.clock.set_fixed_time(dt.datetime(2027,m,d,9,0)); g.reload(); g.wait_for_selector('#app:not([hidden])'); w(1000)
    pops=lambda:g.locator('.cu').count()
    act('tab','accs'); act('acc','acc_card'); act('edit'); w(); g.select_option('#f_settle','24'); g.select_option('#f_pay','1'); ok(); g.go_back(); w()
    act('tab','more'); act('go','subs'); w()
    for n,a,d in (('Music','1999','2027-01-21'),('AppleCare','1299','2027-01-30')):
        act('nw'); w(); fl('name',n); fl('a',a); g.select_option('#f_freq','m1'); fl('next',d); g.select_option('#f_acc','acc_card'); ok()
    g.go_back(); w(); act('go','lending'); act('addP'); fl('name','Nikhil Sahu'); g.select_option('#f_dir','1'); fl('a','57'); ok(); act('addEmi'); w(); fl('name','Fridge EMI'); fl('a','11286'); fl('n','6'); fl('done','2'); fl('paid','2'); ok(); w(500)
    jump(1,17); assert pops()==0
    jump(1,20); assert pops()==1; t=g.inner_text('.cu'); print(t); assert 'Music' in t and 'Nikhil' in t and 'AppleCare' not in t and '11,343.00' in t; shot(g,'pop1')
    for n_,W,H in (('mac',1440,900),('ipad',834,1194),('se',320,640)):
        g.set_viewport_size({'width':W,'height':H}); shot(g,'pop_'+n_); assert g.evaluate("document.documentElement.scrollWidth<=innerWidth")
    g.set_viewport_size({'width':402,'height':874})
    g.locator('.cu .row',has_text='Nikhil').click(); w(500); h=up.unquote(g.get_attribute('#over [data-w]','href')); print(h); assert 'my card bill comes on 23 Jan' in h or 'My card bill comes on 23 Jan' in h; shot(g,'pop2')
    # pay before the bill
    g.locator('#over [data-g]').click(); w(); act('fld','to'); act('setAcc','acc_bank'); act('save'); w(700); r=g.evaluate("async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');const p=C.live(St.S,'acc').find(a=>a.emi);return C.emis(St.S,p.id,'2027-01-23').map(i=>[i.paidN,i.owed])}"); print('paid early',r); assert r[0][0]==3 and r[0][1]==0
    jump(1,20); assert pops()==0; jump(1,21); assert pops()==0; jump(1,23); assert pops()==0
    jump(1,27); assert pops()==1 and 'AppleCare' in g.inner_text('.cu'); g.locator('.cu [data-x]').click(); w(); jump(1,28); assert pops()==0
    jump(2,20); assert pops()==1 and 'Nikhil' in g.inner_text('.cu'),pops(); g.locator('.cu [data-x]').click(); w(); jump(2,20); assert pops()==0
    # + stays, themes set the strip
    assert g.locator('meta[name=apple-mobile-web-app-status-bar-style]').get_attribute('content')=='black-translucent'
    print('popup ok')
    # two devices: shown on one, not on the other
    c2,h=ctx(b); a,t2,f2,w2,g2=tools(h); h.goto(U); h.wait_for_selector('.abox'); t2('login'); f2('login','admin@example.com'); f2('pw','whatever12'); g2(); w2(900); g2(); w2(500); f2('code',code(h,'admin@example.com')); f2('pw','longpass12'); g2(); h.wait_for_selector('#auth [name=username]'); f2('username','rohit'); g2(); w2(1500)
    while h.locator('#over .op').count(): h.locator('#over .op').last.click(); w2(500)
    h.wait_for_selector('#app:not([hidden])'); d=(dt.date.today()+dt.timedelta(2)).isoformat()
    h.evaluate("async(d)=>{const St=await import('/js/store.js');await St.save('rep',{sub:1,start:d,freq:'m1',tpl:{k:'ex',a:9900,acc:'acc_bank',cat:'cat_ex4',note:'iCloud'}});await St.syncNow()}",d); w2(900)
    c3,k=ctx(b); a3,t3,f3,w3,g3=tools(k); k.goto(U); k.wait_for_selector('.abox'); t3('login'); f3('login','rohit'); f3('pw','longpass12'); g3(); k.wait_for_selector('#app:not([hidden])'); w3(1500); k.reload(); w3(2500); n3=k.locator('.cu').count(); print('device 2',n3); assert n3==1; k.locator('.cu [data-x]').click(); w3(2500)
    h.reload(); w2(3000); assert h.locator('.cu').count()==0; print('once over devices ok')
    # Studio Desk
    a('tab','more'); a('go','studio'); w2(900); assert 'Off' in h.inner_text('.page'); shot(h,'st0'); a('mk'); w2(900); key=h.inner_text('.tmp'); assert len(key)==80; shot(h,'st1'); h.locator('.cancel').click(); w2()
    def call(fn,arg,tok=None): return json.loads(h.request.post(U+'/api',data=json.dumps({'fn':fn,'arg':arg,'token':tok or key})).text())
    r=call('studioAccs',{}); print(r); A=r['r']['accounts']; assert all(set(x)=={'id','name'} for x in A) and r['r']['cash']=='acc_cash'
    P=lambda i,**k:{'id':i,'date':'2027-01-05','a':25000,'mode':'UPI','into':'','client':'Asha <b>','number':'VT-1','project':'Villa','note':'first',**k}
    S=lambda l,**k:call('studioSync',{'from':'2027-01-01','count':len(l),'pays':l,**k})
    base=[P('a1'),P('a2',mode='Cash',a=1000.5),P('a3',into='acc_bank')]; r=S(base); print(r); assert r['r']=={'added':3,'changed':0,'removed':0}; assert S(base)['r']=={'added':0,'changed':0,'removed':0}
    get=lambda:h.evaluate("async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');await St.syncNow();for(let i=0;i<40&&St.sync.state==='busy';i++)await new Promise(r=>setTimeout(r,100));return Object.fromEntries(C.live(St.S,'tx').filter(x=>x.id.startsWith('sd_')).map(x=>[x.id,[x.a,x.acc,x.date,x.note,x.client,x.desc||'',(St.S.cat||{})[x.cat]?.name||x.cat]]))}")
    x=get(); print(x); assert x['sd_a1'][0]==2500000 and x['sd_a2'][:2]==[100050,'acc_cash'] and x['sd_a3'][1]=='acc_bank'
    shot(h,'st2')
    # edits here stay, corrections there arrive
    h.evaluate("async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');const t=C.live(St.S,'tx').find(x=>x.id==='sd_a1');const cat=C.live(St.S,'cat').filter(c=>c.k==='in').pop().id;window.cc=cat;await St.write([{id:t.id,t:'tx',d:{k:t.k,date:t.date,a:t.a,acc:t.acc,note:t.note,client:t.client,src:t.src,c:t.c,cat,desc:'mine'}}]);await St.syncNow()}"); w2(900)
    base[0]=P('a1',a=30000); r=S(base); assert r['r']['changed']==1; x=get(); print(x['sd_a1']); assert x['sd_a1'][0]==3000000 and x['sd_a1'][5]=='mine' and h.evaluate("async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');return C.live(St.S,'tx').find(x=>x.id==='sd_a1').cat===window.cc}")
    # through the app: open, save and delete by hand
    a('tab','trans') if 0 else None
    assert S([])['c']=='EMPTY'; assert len(get())==3
    assert S(base[:2])['r']['removed']==1 and 'sd_a3' not in get(); assert S(base)['r']['added']==1 and 'sd_a3' in get()
    h.evaluate("async()=>{const St=await import('/js/store.js');await (St.del||St.remove)('sd_a2');await St.syncNow()}"); w2(900); assert 'sd_a2' not in get(); assert S(base)['r']=={'added':0,'changed':0,'removed':0}; assert 'sd_a2' not in get(); print('deleted by hand stays deleted')
    for bad in (S(base,count=5),S([P('b',date='2026-12-31')]),S([P('b',date='2027-02-30')]),S([P('b',a=-5)]),S([P('b'),P('b')]),S([P('../x')]),S(base,**{'from':'2026-01-01'}),call('studioSync',{'from':'2027-01-01'})): assert bad.get('c')=='BAD',bad
    assert len(get())==2
    for fn in ('sync','aList','restore','linkInfo','linkNew'): r=call(fn,{'since':0}); assert 'e' in r,(fn,r)
    assert call('studioAccs',{},'0'*80)['c']=='AUTH'; ut=h.evaluate("JSON.parse(localStorage.mduser).token"); assert call('studioAccs',{},ut)['c']=='AUTH'; assert key not in h.request.get(U+'/_tree').text()+h.request.get(U+'/_logs').text()
    act2=a; h.go_back(); w2(); a('go','studio'); w2(900); t=h.inner_text('.page'); print(t); assert 'On' in t; shot(h,'st3'); old=key; a('mk'); w2(); h.locator('#over .op').first.click(); w2(900); key=h.inner_text('.tmp'); h.locator('.cancel').click(); w2(); assert call('studioAccs',{},old)['c']=='AUTH' and 'r' in call('studioAccs',{}); a('off'); w2(); h.locator('#over .op').first.click(); w2(900); assert call('studioAccs',{})['c']=='AUTH' and len(get())==2
    h.evaluate("document.documentElement.dataset.theme"); print('ALL OK'); b.close()
print('errors',errs[:8])
