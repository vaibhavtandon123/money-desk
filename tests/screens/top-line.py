from common import *
import datetime as dt
def shot(g,n): g.wait_for_timeout(350); g.screenshot(path=f'{OUT}/v_{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch(); c,g=ctx(b); g.clock.install(time=dt.datetime(2027,1,1,21,0)); g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); w=lambda ms=350:g.wait_for_timeout(ms); w()
    act=lambda a,v=None:g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).last.click(); tot=lambda:g.inner_text('#main .tot').split('\n')
    g.evaluate("""async()=>{const St=await import('/js/store.js');await St.save('acc',{grp:'grp_person',name:'Asha',o:1},'mum');await St.save('acc',{grp:'grp_person',name:'Anil',o:2},'pg');const t=(x,c)=>St.save('tx',{date:'2027-01-01',c,...x});
    await t({k:'adj',a:5000000,acc:'acc_bank',date:'2026-12-31'},1);await t({k:'ex',a:58500,acc:'acc_bank',cat:'cat_ex0'},2);await t({k:'tr',a:370100,acc:'acc_card',to:'mum'},3);await t({k:'tr',a:1500000,acc:'pg',to:'acc_bank',date:'2026-12-31'},4)}"""); w(600)
    act('tab','trans'); w(); t=tot(); print(t); assert t==['Income','0.00','Expense','585.00','Remaining','45,714.00']; assert 'Quick' not in g.inner_text('body'); shot(g,'home'); act('go','free'); w(); assert '45,714.00' in g.locator('.page').last.inner_text(); g.go_back(); w(); g.locator('#main .mon button').first.click(); w(); print(tot()); assert tot()[4:]==['Remaining','50,000.00'] and g.locator('#main .tot button').count()==0; g.locator('#main .mon button').last.click(); w()
    for s in ('cal','sum'): act('sub',s); w(); assert tot()==t
    act('sub','month'); w(); assert 'Remaining' not in tot(); act('sub','memo'); w(); assert g.locator('#main .tot').count()==0; act('sub','daily'); w()
    act('tab','accs'); w(); t=g.inner_text('#main'); assert '49,415.00' in t and '₹ 18,701.00 kept for card bills and people' in t and '45,714.00' in t,t[:300]; shot(g,'acc'); act('go','free'); w(); t=g.locator('.page').last.inner_text(); print(t); assert 'Kept for people you owe' in t and 'Anil' in t; shot(g,'free'); g.go_back(); w()
    g.evaluate("async()=>{const St=await import('/js/store.js');await St.save('tx',{k:'ex',a:234567890,acc:'acc_bank',cat:'cat_ex5',date:'2027-01-01',c:8});await St.save('tx',{k:'in',a:345678901,acc:'acc_bank',cat:'cat_in0',date:'2027-01-01',c:9})}"); act('tab','trans'); w(600); print(tot()); shot(g,'big')
    for n,W,H in (('mac',1440,900),('ipad',834,1194),('se',320,640)):
        g.set_viewport_size({'width':W,'height':H}); shot(g,n); cut=g.evaluate("[...document.querySelectorAll('#main .tot b')].filter(e=>e.scrollWidth>e.clientWidth).length"); print(n,'cut',cut); assert g.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print('ALL OK'); b.close()
print('errors',errs[:8])
