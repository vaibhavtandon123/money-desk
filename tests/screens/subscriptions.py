from common import *
import datetime as dt
def shot(g,n): g.wait_for_timeout(350); g.screenshot(path=f'{OUT}/s_{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch(); c,g=ctx(b); g.clock.install(time=dt.datetime(2027,1,1,7,0)); g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); w=lambda ms=350:g.wait_for_timeout(ms); w()
    act=lambda a,v=None:g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).last.click()
    ok=lambda:(g.locator('#over form .btn:not(.o)').click(),w()); pg=lambda:g.locator('.page').last.inner_text(); fl=lambda n,v:g.fill('#f_'+n,v); op=lambda:(g.locator('#over .op').first.click(),w(500))
    def jump(m,d,y=2027):
        g.clock.set_fixed_time(dt.datetime(y,m,d,7,0)); g.reload(); g.wait_for_selector('#app:not([hidden])'); w(900); (g.locator('#over [data-x]').click(),w()) if g.locator('.cu').count() else None
    def add(n,a,f,d,acc):
        act('nw'); w(); fl('name',n); fl('a',a); g.select_option('#f_freq',f); fl('next',d); g.select_option('#f_acc',acc); ok()
    act('tab','more'); shot(g,'subm0'); act('go','subs'); w(); assert 'again and again' in pg(); shot(g,'sub0')
    act('nw'); w(); ok(); assert 'Enter a name' in g.inner_text('#over .err'); fl('name','X'); ok(); assert 'amount' in g.inner_text('#over .err'); fl('a','5'); fl('next','2026-12-31'); ok(); assert 'before today' in g.inner_text('#over .err'); assert 'Subscriptions' in g.locator('#f_cat option:checked').inner_text(); shot(g,'subform'); g.locator('#over .cancel').click(); w()
    add('Music','1999','m1','2027-01-18','acc_card'); add('Broadband','942.82','m1','2027-01-03','acc_bank'); add('YouTube Premium','299','m1','2027-01-03','acc_card'); add('Design tools','7006','y1','2027-07-15','acc_card'); t=pg(); print(t); assert '3,824.65' in t and '45,895.84' in t and 'in 2 days' in t; shot(g,'subs')
    g.go_back(); w(); shot(g,'subm1'); act('go','payday'); w(); t=pg(); assert 'Broadband' in t and 'Music' not in t; act('open'); w(); assert 'Next charge' in pg(); g.go_back(); w(); g.go_back(); w(); act('tab','trans'); w(); assert 'renew' not in g.inner_text('#main'); shot(g,'subhome')
    jump(1,18); t=g.inner_text('#main'); assert '1,999.00' in t and '3,240.82' in t,t; act('tab','more'); act('go','subs'); w(); g.locator('.page [data-a=one]',has_text='Music').click(); w(); assert '18 Feb' in pg() and pg().count('1,999.00')>=3,pg(); shot(g,'sub1')
    # correct a charge
    act('tx'); w(); act('fld','amt'); 
    g.go_back(); w()
    try: g.locator('#over .op').first.click(timeout=500); w()
    except Exception: pass
    # pause over a renewal: nothing added, then continue
    act('pz'); w(); assert 'may still charge' in g.inner_text('#over'); op(); assert 'Paused' in pg()
    jump(3,1); act('tab','more'); act('go','subs'); w(); t=pg(); assert 'Paused' in t; n=lambda:g.evaluate("async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');return C.live(St.S,'tx').filter(x=>x.note==='Music').map(x=>x.date)}"); assert n()==['2027-01-18'],n()
    g.locator('.page [data-a=one]',has_text='Music').click(); w(); act('rs'); w(500); assert '18 Mar' in pg() and n()==['2027-01-18'],(pg(),n())
    # cancel, undo, cancel, start again with a new date and price
    act('cn'); w(); op(); assert 'Cancelled' in pg(); g.locator('#toast button').click(); w(500); assert '18 Mar' in pg(); act('cn'); w(); op(); act('ag'); w(); fl('a','2500'); fl('next','2027-03-01'); ok(); w(500); assert n()==['2027-03-01','2027-01-18'] and '2,500.00' in pg() and '1 Apr' in pg(),(n(),pg())
    # edit keeps the schedule, delete with undo
    act('ed'); w(); fl('name','Music Pro'); ok(); assert 'Music Pro' in pg() and '1 Apr' in pg(); act('ed'); w(); g.locator('[data-extra]').click(); w(); op(); w(400); assert 'Music' not in pg(),pg(); g.locator('#toast button').click(); w(500); assert 'Music Pro' in pg()
    # repeats added at the start of the month follow the changes
    g.evaluate("async()=>{const St=await import('/js/store.js');await St.setPref({repShow:'month'});await St.runDue()}"); w(400); mv=lambda:g.evaluate("async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');return C.live(St.S,'tx').filter(x=>x.note.startsWith('Broadband')&&x.date>='2027-03-01').map(x=>[x.date,x.a])}"); assert mv()==[['2027-03-03',94282]],mv()
    g.locator('.page [data-a=one]',has_text='Broadband').click(); w(); act('ed'); w(); fl('a','1000'); ok(); w(300); assert mv()==[['2027-03-03',100000]],mv(); act('pz'); w(); op(); assert mv()==[]; act('rs'); w(500); assert mv()==[['2027-03-03',100000]],mv(); act('ed'); w(); fl('next','2027-03-10'); ok(); w(300); assert mv()==[['2027-03-10',100000]],mv()
    g.go_back(); w(); g.go_back(); w()
    # a plain repeat moves over
    g.evaluate("async()=>{const St=await import('/js/store.js');await St.save('rep',{start:'2027-03-20',freq:'m1',tpl:{k:'ex',a:9900,acc:'acc_bank',cat:'cat_ex4',note:'iCloud'}});await St.setPref({repShow:'date',simple:false})}"); w(); act('tab','more'); act('go','repeats'); w(); assert 'iCloud' in pg() and 'Broadband' not in pg(); act('er'); w(); g.locator('#over .op',has_text='Move').click(); w(400); assert 'iCloud' not in pg(); g.go_back(); w(); act('go','subs'); w(); assert 'iCloud' in pg()
    for n_,W,H in (('mac',1440,900),('ipadl',1194,834),('ipad',834,1194),('se',320,640)):
        g.set_viewport_size({'width':W,'height':H}); w(500); shot(g,'sub_'+n_); assert g.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print('ALL OK'); b.close()
print('errors',errs[:8])
