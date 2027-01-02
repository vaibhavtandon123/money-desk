from common import *
import datetime as dt, urllib.parse as up
def shot(g,n): g.wait_for_timeout(350); g.screenshot(path=f'{OUT}/s_{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch(); c,g=ctx(b); g.clock.install(time=dt.datetime(2027,1,1,7,0)); g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); w=lambda ms=350:g.wait_for_timeout(ms); w()
    act=lambda a,v=None:g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).last.click()
    ok=lambda:(g.locator('#over form .btn:not(.o)').click(),w()); pg=lambda:g.locator('.page').last.inner_text(); fl=lambda n,v:g.fill('#f_'+n,v)
    act('tab','accs'); assert 'available' not in g.inner_text('#main'); act('acc','acc_card'); assert 'limit' not in pg().lower(); act('edit'); w(); fl('limit','78000'); g.select_option('#f_settle','24'); g.select_option('#f_pay','1'); ok(); assert 'Available limit' in pg() and '78,000.00' in pg() and '0%' in pg(),pg(); g.go_back(); w(); assert '78,000.00 available' in g.inner_text('#main')
    act('tab','more'); act('go','lending'); act('addP'); fl('name','Nikhil Sahu'); g.select_option('#f_dir','1'); fl('a','57'); ok(); act('addEmi'); w(); fl('name','Fridge EMI'); fl('a','11157'); fl('n','6'); fl('done','2'); fl('paid','2'); ok(); w(500); act('one','3'); fl('a','11286'); ok(); g.go_back(); w(); g.go_back(); w(); g.go_back(); w()
    act('tab','trans'); w(); assert 'Collect' not in g.inner_text('#main'); act('tab','accs'); act('acc','acc_card'); w(); t=pg(); assert '44,757.00 of this is EMIs' in t and '57%' in t and '33,243.00' in t,t; shot(g,'lim1'); g.go_back(); w(); shot(g,'lim0')
    g.clock.set_fixed_time(dt.datetime(2027,1,23,9,0)); g.reload(); g.wait_for_selector('#app:not([hidden])'); w(900); assert 'Collect' not in g.inner_text('#main'); t=g.inner_text('.cu'); assert 'Collect from Nikhil Sahu' in t and '11,343.00' in t,t; shot(g,'col0')
    g.locator('.cu [data-n]').first.click(); w(); t=g.inner_text('#over'); assert 'Fridge EMI 3 of 6' in t and '11,286.00' in t and '57.00' in t,t; shot(g,'col1'); h=g.get_attribute('#over [data-w]','href'); print(up.unquote(h)); assert h.startswith('https://wa.me/?text=')
    g.locator('#over [data-g]').click(); w(); act('fld','to'); act('setAcc','acc_bank'); shot(g,'col2'); act('save'); w(700); assert 'Collect' not in g.inner_text('#main'); r=g.evaluate("async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');const p=C.live(St.S,'acc').find(a=>a.emi);return [C.balances(St.S)[p.id],C.emis(St.S,p.id).map(i=>[i.paidN,i.owed,i.list[3].left]),C.balances(St.S).acc_bank]}"); assert r==[0,[[3,0,1115700]],1134300],r
    # untick on the EMI page brings the reminder back
    act('tab','more'); act('go','lending'); w(); act('acc'); w(); act('emi'); w(); act('tick','3'); w(); g.locator('#over .op').click(); w(500); g.go_back(); w(); assert 'Collect' in pg(),pg(); act('collect'); w(); assert 'WhatsApp' in g.inner_text('#over'); g.locator('#over .cancel').click(); w(); [ (g.go_back(),w()) for _ in range(2)]
    # red, over the limit, then no limit
    act('tab','accs'); act('acc','acc_card'); act('edit'); w(); fl('limit','40000'); ok(); assert 'Over the limit by' in pg() and '112%' in pg(),pg(); shot(g,'lim2'); act('edit'); w(); fl('limit',''); ok(); assert 'limit' not in pg().lower(); act('edit'); w(); fl('limit','50000'); ok(); g.go_back(); w()
    for n,W,H in (('mac',1440,900),('se',320,640)):
        g.set_viewport_size({'width':W,'height':H}); w(500); shot(g,'lim_'+n); act('tab','trans'); shot(g,'col_'+n); act('tab','accs'); assert g.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print('ALL OK'); b.close()
print('errors',errs[:8])
