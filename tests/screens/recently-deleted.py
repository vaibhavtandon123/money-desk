from common import *
def shot(g,n): g.wait_for_timeout(350); g.screenshot(path=f'{OUT}/w_{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch(); c,g=ctx(b); g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); w=lambda ms=350:g.wait_for_timeout(ms); w()
    act=lambda a,v=None:g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).last.click(); pg=lambda:g.locator('.page').last.inner_text()
    g.evaluate("""async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');const T=C.today(),s=(t,d,i)=>St.save(t,d,i);await s('tx',{k:'ex',a:8000,acc:'acc_bank',cat:'cat_ex0',note:'Omelet bread',date:T,c:1},'t1');await s('tx',{k:'ex',a:260000,acc:'acc_bank',cat:'cat_ex3',note:'Car rental',date:T,c:2},'t2');await s('tx',{k:'tr',dep:1,exp:'t2',a:100000,acc:'acc_bank',to:'acc_dep',note:'Car rental',date:T,c:3},'dp_t2');await s('acc',{grp:'grp_other',name:'To get back'},'acc_dep');
    await s('tag',{name:'<b class=pwn>trip'},'g1');await s('bmk',{k:'ex',a:500,acc:'acc_cash',cat:'cat_ex0',note:'Chai'},'k1');await s('memo',{title:'Shoot list',date:T},'m1');await s('rep',{start:C.addDays(T,5),freq:'m1',sub:1,tpl:{k:'ex',a:29900,acc:'acc_card',cat:'cat_ex4',note:'YouTube'}},'r1')}"""); w(600)
    act('tab','more'); act('go','trash'); w(); assert 'Nothing was deleted' in pg(); shot(g,'0'); g.go_back(); w()
    act('tab','trans'); act('tx','t2'); w(); act('del'); w(600); g.evaluate("async()=>{const St=await import('/js/store.js');await St.remove('t1');await St.remove('g1','k1','m1','r1')}"); w(500); m=g.inner_text('#main'); assert 'Car rental' not in m and 'Omelet' not in m
    act('tab','more'); act('go','trash'); w(); t=pg(); print(t); assert all(x in t for x in ('Omelet bread','Car rental','with 1 more','Chai','Shoot list','YouTube','Subscription','<b class=pwn>trip')) and g.locator('.pwn').count()==0; shot(g,'1')
    for W,H,n in ((1440,900,'mac'),(834,1194,'ipad'),(320,640,'se')): g.set_viewport_size({'width':W,'height':H}); shot(g,n); assert g.evaluate("document.documentElement.scrollWidth<=innerWidth")
    g.set_viewport_size({'width':402,'height':874})
    g.locator('.row',has_text='Car rental').locator('[data-a=back1]').click(); w(500); assert 'Restored' in g.inner_text('#toast') and 'Car rental' not in pg(); g.go_back(); w(); act('tab','trans'); w(); assert 'Car rental' in g.inner_text('#main'); act('tab','accs'); w(); assert '1,000.00' in g.inner_text('#main')
    # damaged records: opens, and the page says so
    g.evaluate("""async()=>{const St=await import('/js/store.js');await St.save('tx',{k:'ex',a:'abc',acc:'acc_cash',date:'2027-01-01'},'b1');await St.save('rep',{tpl:{k:'ex',a:5}},'b4');await St.save('acc',{grp:'grp_person',name:'P',o:1,emi:[{id:'e1',name:'Y',a:10000,n:5,done:1}]},'px')}"""); g.reload(); g.wait_for_selector('#app:not([hidden])'); w(700); act('tab','more'); act('go','trash'); w(); assert '2 damaged entries are' in pg(); shot(g,'2'); g.go_back(); w(); act('tab','accs'); w(); act('acc','px'); w(); print('person page ok',len(pg()))
    print('ALL OK'); b.close()
print('errors',errs[:8])
