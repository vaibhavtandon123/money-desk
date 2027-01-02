from common import *
def shot(g,n): g.wait_for_timeout(350); g.screenshot(path=f'{OUT}/f_{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch(); c,g=ctx(b); g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); w=lambda ms=350:g.wait_for_timeout(ms); w()
    act=lambda a,v=None:g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).last.click(); pg=lambda:g.locator('.page').last.inner_text()
    act('tab','accs'); w(); assert 'Free to spend' not in g.inner_text('#main')
    g.evaluate("""async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');const T=C.today();await St.save('acc',{grp:'grp_person',name:'Asha',o:1},'mum');
    const t=(x,c)=>St.save('tx',{date:T,c,...x});await t({k:'adj',a:3042982,acc:'acc_bank'},1);await t({k:'adj',a:520000,acc:'acc_cash'},2);await t({k:'ex',a:129900,acc:'acc_card',cat:'cat_ex4'},3);await t({k:'tr',a:370100,acc:'acc_card',to:'mum',note:'Switches'},4)}"""); w(600)
    act('tab','trans'); act('tab','accs'); w(); t=g.inner_text('#main'); assert 'Free to spend' in t and '5,000.00 kept for card bills' in t and '30,629.82' in t,t[:400]; shot(g,'acc')
    act('go','free'); w(); t=pg(); print(t); assert 'For Asha: ₹ 3,701.00' in t and 'Yours: ₹ 1,299.00' in t and 'Still to come' in t; shot(g,'page'); g.go_back(); w()
    for n,W,H in (('mac',1440,900),('ipad',834,1194),('se',320,640)):
        g.set_viewport_size({'width':W,'height':H}); shot(g,n); assert g.evaluate("document.documentElement.scrollWidth<=innerWidth")
        if n=='mac': assert 'Kept for card bills' in g.inner_text('#side')
    act('go','free'); shot(g,'sepage'); act('acc','acc_card'); w(); g.go_back(); w(); g.go_back(); w()
    g.evaluate("async()=>{const St=await import('/js/store.js'),C=await import('/js/core.js');await St.save('tx',{k:'tr',a:500000,acc:'acc_bank',to:'acc_card',date:C.today(),c:9})}"); w(600); assert 'Free to spend' not in g.inner_text('#main')
    print('ALL OK'); b.close()
print('errors',errs[:8])
