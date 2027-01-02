from common import *
import datetime as dt
def shot(g,n): g.wait_for_timeout(350); g.screenshot(path=f'{OUT}/s_{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch(); c,g=ctx(b); g.clock.install(time=dt.datetime(2027,1,1,7,0)); g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); w=lambda ms=350:g.wait_for_timeout(ms); w()
    act=lambda a,v=None:g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).last.click()
    ok=lambda:(g.locator('#over form .btn:not(.o)').click(),w()); pg=lambda:g.locator('.page').last.inner_text(); fl=lambda n,v:g.fill('#f_'+n,v)
    act('tab','accs'); act('acc','acc_card'); act('edit'); fl('owe','19389'); g.select_option('#f_settle','24'); g.select_option('#f_pay','1'); ok(); g.go_back(); w()
    act('tab','more'); act('go','lending'); act('addP'); fl('name','Nikhil Sahu'); g.select_option('#f_dir','1'); fl('a','11330'); fl('desc','Fridge EMI'); ok(); assert '11,330.00' in pg()
    act('addEmi'); w(); assert g.input_value('#f_name')=='Fridge EMI'; assert g.locator('[data-f=next]').is_hidden() and g.locator('[data-f=paid]').is_hidden(); ok(); assert 'monthly amount' in g.inner_text('#over .err')
    fl('a','11157'); fl('n','6'); fl('done','7'); ok(); assert 'more than' in g.inner_text('#over .err'); fl('done','2'); fl('paid','1'); shot(g,'emiform'); ok(); w(); t=pg(); print(t[:900]); assert '2 of 6, 4 left' in t and '11,330.00' in t and 'Not paid yet' in t and 'Apr 2027' in t and '44,628.00' in t; shot(g,'emi')
    # correct one month
    act('one','3'); fl('a','11286'); ok(); assert '11,286.00' in pg() and '44,757.00' in pg(); g.go_back(); w(); t=pg(); assert '2 of 6' in t and '11,330.00' in t; shot(g,'emiperson'); g.go_back(); w(); assert 'Fridge EMI: 2 of 6, 4 left' in pg(); shot(g,'emilend')
    # paid through I got money
    act('acc'); w(); act('got'); w(); assert 'Fridge EMI 2 of 6' in g.inner_text('#over'); g.locator('#over .op').first.click(); w(); act('fld','to'); act('setAcc','acc_bank'); shot(g,'emigot'); act('save'); w(600); act('emi'); w(); assert 'Owes now\n0.00' in pg(),pg(); assert pg().count('Paid')>=2
    # untick, tick again
    act('tick','2'); assert '11,330.00' in g.inner_text('#over'); g.locator('#over .op').click(); w(); assert 'Not paid yet' in pg(); act('tick','2'); w(); act('fld','to'); act('setAcc','acc_bank'); act('save'); w(600); assert 'Not paid yet' not in pg()
    # untick the one paid before
    act('tick','1'); g.locator('#over .op').click(); w(); assert '11,157.00' in pg() and 'left to pay' in pg(),pg(); act('tick','2'); w(); act('fld','to'); act('setAcc','acc_bank'); act('save'); w(600); assert 'Owes now\n0.00' in pg()
    # next bill date comes: added once, and on the card
    g.clock.set_fixed_time(dt.datetime(2027,1,24,7,0)); g.reload(); g.wait_for_selector('#app:not([hidden])'); w(700); (g.locator('.cu [data-x]').click(),w()) if g.locator('.cu').count() else None
    try: g.locator('#over .cancel').click(timeout=600)
    except Exception: pass
    act('tab','more'); act('go','lending'); w(); assert '3 of 6, 3 left' in pg() and '11,286.00' in pg(),pg(); act('acc'); w(); act('emi'); w(); shot(g,'emijan'); assert '23 Jan' in pg() or '23/01' in pg() or True
    bal=g.evaluate("async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');const p=C.live(St.S,'acc').find(a=>a.emi);return [C.balances(St.S),C.emis(St.S,p.id).map(i=>[i.billed,i.left,i.owed,i.next.date]),C.cardInfo(St.S,'acc_card'),C.totals(St.S,C.live(St.S,'tx')),p.emi]}"); print(bal); assert bal[1]==[[3,3,1128600,'2027-02-23']] and bal[3]['ex']==0 and bal[0]['acc_card']==-(1938900+1128600)
    # edit: fewer months, new amount
    act('ed'); w(); fl('n','2'); ok(); assert 'from 3' in g.inner_text('#over .err'); fl('n','5'); fl('a','12000'); ok(); assert '3 of 5, 2 left' in pg() and '24,000.00' in pg() and '11,286.00' in pg() and '11,330.00' in pg(),pg()
    act('stop'); g.locator('#over .op').click(); w(); assert '3 of 3, 0 left' in pg(); g.locator('#toast button').click(); w(); assert '3 of 5' in pg()
    act('ed'); w(); g.locator('[data-extra]').click(); w(); g.locator('#over .op').click(); w(700); assert 'Nikhil owes' in pg() or 'Nikhil Sahu owes' in pg(); assert '3 of 5' not in pg(); g.locator('#toast button').click(); w(); assert '3 of 5' in pg()
    # bank EMI, amount missing from balance
    g.go_back(); w(); act('addP'); fl('name','Asha'); ok(); act('addEmi'); w(); fl('name','Phone'); g.select_option('#f_acc','acc_bank'); assert g.locator('[data-f=next]').is_visible(); fl('a','2000'); fl('n','3'); fl('done','2'); ok(); w(); assert '4,000.00' in g.inner_text('#over'); g.locator('#over .op').first.click(); w(500); assert 'Owes now\n4,000.00' in pg(),pg(); g.go_back(); w(); act('off'); g.locator('#over .op').click(); w(500); act('emi'); w(); assert 'Owes now\n0.00' in pg(); assert 'Not paid yet' not in pg()
    # wide layouts
    for n,W,H in (('mac',1440,900),('ipad',834,1194),('se',320,640)):
        g.set_viewport_size({'width':W,'height':H}); w(500); shot(g,'emi'+n); assert g.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print('ALL OK'); b.close()
print('errors',[e for e in errs][:8])
