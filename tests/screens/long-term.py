from common import *
import datetime as dt
def shot(g,n): g.wait_for_timeout(350); g.screenshot(path=f'{OUT}/s_{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch(); c,g=ctx(b); g.clock.install(time=dt.datetime(2027,1,10,7,0)); g.goto(U); w=lambda ms=350:g.wait_for_timeout(ms)
    # back on the login screens, error clears while typing
    g.locator('[data-to=login]').click(); w(); g.locator('#auth .btn').click(); w(); assert g.inner_text('#auth .err').strip(); g.locator('#auth input').first.type('a'); assert not g.inner_text('#auth .err').strip(); shot(g,'au1'); g.locator('[data-to=home]').click(); w(); g.locator('[data-to=signup]').click(); w(); g.locator('[data-to=home]').click(); w(); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); w()
    act=lambda a,v=None:g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).last.click()
    ok=lambda:(g.locator('#over form .btn:not(.o)').click(),w()); pg=lambda:g.locator('.page').last.inner_text(); fl=lambda n,v:g.fill('#f_'+n,v); keys=lambda s:[act('key',k) for k in s]; bk=lambda:(g.go_back(),w()); main=lambda:g.inner_text('#main')
    # budget with none set
    act('tab','stats'); act('st','budget'); w(); assert 'no budget yet' in main() and 'Over' not in main(); shot(g,'bud0'); act('st','stats'); act('tab','trans')
    # new bookmark
    act('bookmarks'); w(); act('nb'); w(); keys('50'); act('key','ok'); act('setCat','cat_ex0'); act('fld','acc'); act('setAcc','acc_cash'); g.locator('[data-i=note]').last.fill('tea'); act('save'); w(500); assert 'Tea' in pg() and '50.00' in pg(),pg(); bk()
    # quick add: capitals, no names, client
    g.evaluate("async()=>{const St=await import('/js/store.js'),C=await import('/js/core.js');await St.save('tx',{k:'in',a:2500000,acc:'acc_bank',cat:'cat_in0',client:'Epic Studio',date:C.today(),c:1})}"); w(500)
    # notes start with a capital, iPhone stays
    act('tab','trans')
    for n,x in (('petrol pump','Petrol pump'),('iPhone cover','iPhone cover')):
        act('add'); w(); keys('100'); act('key','ok'); act('setCat','cat_ex3'); act('fld','acc'); act('setAcc','acc_cash'); g.locator('[data-i=note]').last.fill(n); act('save'); w(500); assert x in main()
    # long term
    act('tab','accs'); act('newAcc'); w(); g.select_option('#f_grp','grp_invest'); w(); assert g.locator('[data-f=long]').is_hidden(); fl('name','Mutual Funds'); fl('bal','200000.50'); ok(); act('newAcc'); w(); assert g.locator('[data-f=long]').is_visible(); fl('name','FD'); fl('bal','1000'); g.locator('#f_long').click(); ok(); t=main(); print(t[-260:]); assert 'Long term\n₹ 2,01,000.50' in t and 'Everything together' in t and 'Investments' not in t; tot=g.inner_text('#main .tot'); assert '24,800.00' in tot,tot; shot(g,'lt1'); act('worth'); w(); assert 'Long term' in pg(); shot(g,'lt2'); bk()
    g.locator('#main .row',has_text='FD').click(); w(); act('edit'); w(); assert g.get_attribute('#f_long','aria-checked')=='true'; g.locator('#f_long').click(); ok(); bk(); assert '25,800.00' in g.inner_text('#main .tot')
    g.locator('#main .row',has_text='Mutual').click(); w(); act('edit'); w(); assert g.get_attribute('#f_long','aria-checked')=='true'; ok(); bk(); assert '25,800.00' in g.inner_text('#main .tot')
    # EMI with an unrelated loan: kept apart, and already paid is remembered
    act('tab','more'); act('go','lending'); act('addP'); fl('name','Asha'); g.select_option('#f_dir','1'); fl('a','7000'); ok(); act('addEmi'); w(); fl('name','Fridge'); fl('a','10000'); fl('n','6'); fl('done','2'); fl('paid','1'); ok(); w(); assert 'already owes you' in g.inner_text('#over') and '7,000.00' in g.inner_text('#over'); shot(g,'emq'); g.locator('#over .op').nth(1).click(); w(); assert '10,000.00 is billed' in g.inner_text('#over'); g.locator('#over .op').nth(1).click(); w(500)
    r=g.evaluate("async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');const p=C.live(St.S,'acc').find(a=>a.emi);return [C.balances(St.S)[p.id],p.emi[0].paid,C.emis(St.S,p.id)[0].paidN]}"); assert r==[700000,2,2],r
    while g.locator('.page').count(): bk()
    # deleted future charge stays deleted after an edit
    r=g.evaluate("""async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');await St.setPref({repShow:'month'});await St.save('rep',{sub:1,start:'2027-01-20',freq:'m1',tpl:{k:'ex',a:9900,acc:'acc_cash',cat:'cat_ex4',note:'iCloud'}},'rx');await St.runDue();const a=!!C.get(St.S,'rp_rx_2027-01-20');await St.remove('rp_rx_2027-01-20');return a}"""); assert r
    act('go','subs'); w(); act('one','rx'); w(); act('ed'); w(); fl('a','120'); ok(); w(); assert not g.evaluate("async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');return !!C.get(St.S,'rp_rx_2027-01-20')}"); bk(); bk()
    # import: a Tax column does not replace Amount, and a Money Manager file still reads INR
    r=g.evaluate("""async()=>{const P=await import('/js/pages.js');const a=P.planImport([['Date','Account','Tax','Category','Amount','Income/Expense'],['2027-01-02','Cash',5,'Food',100,'Expense']]),b=P.planImport([['Date','Account','Category','Subcategory','Note','INR','Income/Expense','Description','Amount','Currency','Account'],['2027-01-02','Cash','Food','','x',830,'Exp.','',10,'USD',10]]);return [a.items[0].a,b.items[0].a]}"""); assert r==[10000,83000],r
    # + steps aside while scrolling
    g.evaluate("async()=>{const St=await import('/js/store.js');await St.write([...Array(40)].map((_,i)=>({id:'z'+i,t:'tx',d:{k:'ex',a:100,acc:'acc_cash',cat:'cat_ex0',date:'2027-01-0'+(i%9+1),c:i}})))}"); act('tab','trans'); w(); g.evaluate("document.querySelector('#main .scr').scrollTop=300"); w(300); assert 'away' not in g.get_attribute('.fab','class'); g.evaluate("document.querySelector('#main .scr').scrollTop=100"); w(300); assert 'away' not in g.get_attribute('.fab','class'); act('sub','cal'); shot(g,'cal2')
    g.set_viewport_size({'width':1440,'height':900}); w(500); act('tab','accs'); shot(g,'lt_mac'); assert 'Everything together' in g.inner_text('#side'); assert 'Petrol' in (act('tab','trans'),act('sub','daily'),main())[-1]
    print('ALL OK'); b.close()
print('errors',errs[:8])
