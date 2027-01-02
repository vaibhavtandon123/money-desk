from common import *
import datetime as dt
def shot(g,n): g.wait_for_timeout(350); g.screenshot(path=f'{OUT}/s_{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch(); c,g=ctx(b); g.clock.install(time=dt.datetime(2027,1,2,7,0)); g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); w=lambda ms=350:g.wait_for_timeout(ms); w()
    act=lambda a,v=None:g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).last.click()
    ok=lambda:(g.locator('#over form .btn:not(.o)').click(),w()); pg=lambda:g.locator('.page').last.inner_text(); fl=lambda n,v:g.fill('#f_'+n,v); keys=lambda s:[act('key',k) for k in s]
    J=lambda:g.evaluate("async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js'),S=St.S,b=C.balances(S),t=C.totals(S,C.live(S,'tx'));return [b.acc_bank||0,b.acc_dep||0,t.in,t.ex,C.worth(S).total]}")
    bk=lambda:(g.go_back(),w())
    act('tab','more'); act('go','deposits'); w(); assert 'listed here' in pg(); bk(); act('tab','trans')
    # expense with a refundable part
    act('add'); w(); keys('3600'); act('key','ok'); act('setCat','cat_ex2'); act('fld','acc'); act('setAcc','acc_bank'); (g.locator('[data-a=full]').last.click() if g.locator('[data-a=full]').count() else 0, act('fld','rf')); w(); keys('5000'); assert 'more than the amount' in pg(); act('key','<'); act('key','<'); act('key','<'); act('key','<'); keys('1000'); shot(g,'rf1'); act('key','ok'); w(); assert '2,600.00 is spending' in pg(),pg(); g.locator('[data-i=note]').last.fill('Car rental'); shot(g,'rf2'); act('save'); w(600); assert J()==[-360000,100000,0,260000,-260000],J(); t=g.inner_text('#main'); assert '2,600.00' in t and 'To get back' in t; shot(g,'rf3')
    # edit from the list: total shown again, change both
    g.locator('.tx',has_text='2,600.00').first.click(); w(); assert '3,600' in pg() and '1,000.00 comes back' in pg(),pg(); act('fld','amt'); [act('key','<') for _ in range(4)]; keys('4000'); act('key','ok'); act('save'); w(600); assert J()==[-400000,100000,0,300000,-300000],J()
    # deposit page from its own row, got part back, rest waits
    g.locator('.tx',has_text='1,000.00').first.click(); w(); assert 'Paid from' in pg() and '3,000.00' in pg(); shot(g,'rf4'); act('got'); w(); fl('a','1200'); ok(); assert 'is left' in g.inner_text('#over .err'); fl('a','700'); g.select_option('#f_acc','acc_cash'); ok(); g.locator('#over .op').first.click(); w(500); assert J()==[-400000,30000,0,300000,-300000],J()
    act('lost'); w(); assert g.input_value('#f_a')=='300' and 'Transport' in g.locator('#f_cat option:checked').inner_text(); ok(); w(); assert J()==[-400000,0,0,330000,-330000] and 'Got it back' not in pg(),(J(),pg())
    # correct a return, cannot go above
    g.locator('.page [data-a=b]',has_text='Not returned').click(); w(); g.locator('[data-extra]').click(); w(500); assert J()[1]==30000; act('b'); w(); fl('a','1100'); ok(); assert 'or less' in g.inner_text('#over .err'); fl('a','1000'); ok(); w(); assert J()[1]==0; 
    # refundable cannot go below what is recorded, delete takes all along
    act('ed'); w(); (g.locator('[data-a=full]').last.click() if g.locator('[data-a=full]').count() else 0, act('fld','rf')); [act('key','<') for _ in range(4)]; keys('500'); act('key','ok'); act('save'); w(); assert 'already recorded' in g.inner_text('#toast'),g.inner_text('#toast'); act('del'); w(700); assert g.inner_text('#over')==''; assert J()==[0,0,0,0,0],J(); g.locator('#toast button').click(); w(500); assert J()[3]==300000
    while g.locator('.page').count(): bk()
    # only a deposit inside the entry screen, and copy of an entry with one
    act('add'); w(); keys('500'); act('key','ok'); (g.locator('[data-a=full]').last.click() if g.locator('[data-a=full]').count() else 0, act('fld','rf')); keys('500'); act('key','ok'); act('fld','acc'); act('setAcc','acc_bank'); g.locator('[data-i=note]').last.fill('Locker key'); act('save'); w(600); assert J()[1]==50000 and J()[3]==300000,J()
    g.locator('.tx',has_text='3,000.00').first.click(); w(); act('full') if g.locator('.page [data-a=full]').count() else 0; act('dup'); w(600); assert '1,000.00 comes back' in pg(); act('save'); w(600); assert J()[1]==150000 and J()[3]==600000,J()
    # add a deposit on its own, hidden from pickers, shown in accounts
    act('tab','more'); assert '1,500.00' in g.inner_text('#main'); shot(g,'rf5'); act('go','deposits'); w(); act('nw'); w(); fl('name','Gas cylinder'); fl('a','2200'); g.select_option('#f_acc','acc_bank'); fl('date','2026-12-31'); ok(); w(); assert '3,700.00' in pg(); shot(g,'rf6'); g.locator('.page [data-a=one]',has_text='Gas').click(); w(); act('ed'); w(); g.locator('[data-extra]').click(); w(); w(700); assert 'To get back' in pg() and J()[1]==150000; bk(); act('tab','accs'); assert 'To get back' in g.inner_text('#main'); act('acc','acc_dep'); w(); assert 'Locker key' in pg(); bk()
    act('tab','trans'); act('add'); w(); act('fld','acc'); assert 'To get back' not in pg(); act('kind','tr'); act('fld','to'); assert 'To get back' not in pg() and 'Refundable' not in pg(); act('kind','in'); assert 'Refundable' not in pg()
    for n,W,H in (('se',320,640),('mac',1440,900)):
        g.set_viewport_size({'width':W,'height':H}); w(); act('kind','ex'); act('fld','amt'); keys('12345'); (g.locator('[data-a=full]').last.click() if g.locator('[data-a=full]').count() else 0, act('fld','rf')); keys('10000'); act('key','ok'); w(); shot(g,'rf_'+n); assert g.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print('ALL OK'); b.close()
print('errors',errs[:8])
