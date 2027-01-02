from common import *
def main():
  with sync_playwright() as p:
    b=p.chromium.launch(); c,g=ctx(b); g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); g.wait_for_timeout(300)
    T=lambda s:g.locator(s).last
    act=lambda a,v=None:g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).last.click()
    shot=lambda n:(g.wait_for_timeout(280),g.screenshot(path=f'{OUT}/s_{n}.png'))
    keys=lambda s:[act('key',k) for k in s]
    shot('simple'); act('add'); g.wait_for_timeout(300); act('close'); shot('simpleadd'); assert g.locator('[data-a=rep]').count()==0; g.go_back(); g.wait_for_timeout(300); act('tab','more'); act('simple'); g.wait_for_timeout(200); act('tab','trans')
    # expense
    act('add'); g.wait_for_timeout(300); keys('120+30'); shot('keypad'); act('key','ok'); shot('cats'); act('setCat','cat_ex0'); act('setAcc','acc_bank'); T('[data-i=note]').fill('Chai'); act('save'); g.wait_for_timeout(400)
    assert '150.00' in g.inner_text('.tot'), g.inner_text('.tot')
    # income w/ client, continue
    act('add'); act('kind','in'); act('fld','amt'); keys(['5','0','000']); act('key','ok'); act('setCat','cat_in0'); act('fld','acc'); act('setAcc','acc_bank'); act('client'); g.locator('#over input').fill('Acme Studio'); g.locator('#over .btn').click(); T('[data-i=note]').fill('Shoot'); shot('income'); act('save'); g.wait_for_timeout(400)
    # card expense
    act('add'); keys('2499.50'); act('key','ok'); act('setCat','cat_ex5'); act('fld','acc'); act('setAcc','acc_card'); act('save'); g.wait_for_timeout(400)
    # lending
    act('tab','more'); shot('more'); act('go','lending'); act('addP'); g.locator('#over input').first.fill('Rahul'); g.locator('#over form .btn').click(); g.wait_for_timeout(400); act('gave'); g.wait_for_timeout(300); keys(['5','000']); act('key','ok'); act('fld','acc'); act('setAcc','acc_bank'); act('save'); g.wait_for_timeout(500); shot('person'); assert 'Rahul owes you' in T('.page').inner_text()
    act('got'); g.wait_for_timeout(300); keys(['2','000']); act('key','ok'); g.wait_for_timeout(100)
    act('save'); g.wait_for_timeout(500); assert '3,000.00' in T('.page').inner_text(), T('.page').inner_text()
    g.go_back(); g.wait_for_timeout(200); shot('lending'); g.go_back(); g.wait_for_timeout(300)
    act('tab','trans'); shot('daily'); tot=g.inner_text('.tot'); assert '2,649.50' in tot and '50,000.00' in tot, tot
    for s in ['cal','month','sum','memo']: act('sub',s); shot(s)
    act('memo'); g.locator('[data-t]').fill('Plan'); g.locator('.page textarea').fill('January start'); g.go_back(); g.wait_for_timeout(400); assert 'Plan' in g.inner_text('#main')
    act('sub','daily'); act('tab','stats'); shot('stats'); act('catStat','cat_ex5'); shot('catstat'); g.go_back(); g.wait_for_timeout(300)
    for per in 'WYT': act('per'); g.locator('#over .op',has_text={'W':'Weekly','Y':'Yearly','T':'Trend'}[per]).click(); g.wait_for_timeout(100); shot('per'+per)
    act('st','note'); act('per'); g.locator('#over .op',has_text='Monthly').click(); shot('note')
    act('st','budget'); act('go','budgets'); act('b','cat_ex5'); g.locator('#over input').first.fill('2000'); g.locator('#over form .btn').click(); g.wait_for_timeout(300); act('b','cat_ex0'); g.locator('#over input').first.fill('6000'); g.locator('#over form .btn').click(); g.wait_for_timeout(300); shot('budgets'); g.go_back(); g.wait_for_timeout(300); shot('budget')
    act('tab','accs'); shot('accs'); act('acc','acc_card'); shot('card'); act('pay'); g.wait_for_timeout(300); shot('pay'); act('save'); g.wait_for_timeout(500); assert 'Card bill' in T('.page').inner_text(); shot('card2'); act('edit'); shot('accform'); g.locator('.cancel').click(); g.go_back(); g.wait_for_timeout(300)
    # edit balance
    act('acc','acc_cash'); act('edit'); g.locator('#f_bal').fill('1500'); g.locator('#over form .btn:not(.o)').click(); g.wait_for_timeout(300); assert '1,500.00' in T('.page').inner_text(); g.go_back(); g.wait_for_timeout(300)
    # delete + undo
    act('tab','trans'); g.locator('.tx',has_text='Chai').click(); g.wait_for_timeout(300); shot('edit'); act('del'); g.wait_for_timeout(500); assert g.inner_text('#over')=='' and not g.locator('.tx',has_text='Chai').count(); g.locator('#toast button').click(); g.wait_for_timeout(300); assert g.locator('.tx',has_text='Chai').count()==1
    # guard
    act('add'); g.wait_for_timeout(300); keys('9'); g.go_back(); g.wait_for_timeout(300); assert 'Discard' in g.inner_text('#over'); g.locator('.cancel').click(); g.wait_for_timeout(100); assert g.locator('.page').count()==1; g.go_back(); g.wait_for_timeout(200); g.locator('#over .op').click(); g.wait_for_timeout(300); assert g.locator('.page').count()==0
    # repeat
    act('add'); g.wait_for_timeout(300); keys('999'); act('key','ok'); act('setCat','cat_ex4'); act('fld','acc'); act('setAcc','acc_card'); T('[data-i=note]').fill('AppleCare+'); act('rep'); g.locator('#over .op',has_text=re.compile('^Monthly')).click(); act('save'); g.wait_for_timeout(500); assert g.locator('.tx',has_text='AppleCare+').count()==1
    act('tab','more'); act('go','repeats'); shot('repeats'); assert 'Next' in T('.page').inner_text(); g.go_back(); g.wait_for_timeout(300)
    # long press select
    act('tab','trans'); bx=g.locator('.tx',has_text='Chai').bounding_box(); g.mouse.move(bx['x']+90,bx['y']+20); g.mouse.down(); g.wait_for_timeout(600); g.mouse.up(); g.wait_for_timeout(100); shot('select'); assert '1 selected' in g.inner_text('.selbar'); act('selOff')
    # bookmark
    g.locator('.tx',has_text='Chai').click(); g.wait_for_timeout(250); act('book'); g.wait_for_timeout(200); g.go_back(); g.wait_for_timeout(300); act('bookmarks'); shot('bookmarks'); act('useB'); g.wait_for_timeout(500); shot('usebook'); act('save'); g.wait_for_timeout(500); assert g.locator('.tx',has_text='Chai').count()==2
    # search, filter
    act('search'); g.locator('input[type=search]').fill('chai'); g.wait_for_timeout(100); assert '2 entries' in T('.page').inner_text(); g.locator('input[type=search]').fill('50,000'); g.wait_for_timeout(100); assert 'Shoot' in T('.page').inner_text(); shot('search'); g.go_back(); g.wait_for_timeout(300)
    act('filter'); act('pick','cat_ex0'); shot('filter'); assert '300.00' in T('.page').inner_text(); act('tog'); g.wait_for_timeout(100); g.go_back(); g.wait_for_timeout(300)
    # every settings page
    act('tab','more')
    for v in ['work','calc','entrySet','catsIn','catsEx','accSet','tags','me','news','payday','check','backup','curs','style','help']: act('go',v); shot('p_'+v); g.go_back(); g.wait_for_timeout(250)
    act('go','accSet')
    for v in ['accounts','groups','incl','asExp','deleted']: act('go',v); shot('a_'+v); g.go_back(); g.wait_for_timeout(250)
    g.go_back(); g.wait_for_timeout(250)
    # subcategory
    act('go','catsEx'); act('sub1','cat_ex0'); act('nc'); g.locator('#f_name').fill('Swiggy'); g.locator('#over form .btn').click(); g.wait_for_timeout(300); assert 'Swiggy' in T('.page').inner_text(); g.go_back(); g.wait_for_timeout(200); g.go_back(); g.wait_for_timeout(300)
    # reorder by drag
    act('go','catsEx'); g.wait_for_timeout(350); h=g.locator('.page .drag').nth(0).bounding_box(); g.mouse.move(h['x']+15,h['y']+20); g.mouse.down(); g.mouse.move(h['x']+15,h['y']+90,steps=6); g.mouse.move(h['x']+15,h['y']+135,steps=6); g.mouse.up(); g.wait_for_timeout(300); order=g.locator('.page [data-id]').evaluate_all('e=>e.slice(0,4).map(x=>x.dataset.id)'); assert order[0]!='cat_ex0',order; g.go_back(); g.wait_for_timeout(300)
    # excel round trip
    act('tab','trans'); act('sub','sum'); 
    g.evaluate("navigator.canShare=undefined")
    with g.expect_download() as d: act('excel')
    d.value.save_as(OUT+'/out.xlsx')
    act('tab','more'); act('go','backup')
    with g.expect_download() as d: act('bk')
    d.value.save_as(OUT+'/b.json')
    with g.expect_file_chooser() as f: act('im')
    f.value.set_files(OUT+'/out.xlsx'); g.wait_for_timeout(500); g.wait_for_selector('#over .op'); txt=g.inner_text('#over'); print(txt.replace('\n',' | ')); assert 'already here' in txt; g.locator('.cancel').click()
    open(OUT+'/mm.tsv','w').write('Date\tAccount\tCategory\tSubcategory\tNote\tINR\tIncome/Expense\tDescription\n12/31/2026 10:00:00\tHDFC\t🍜 Food\tDinner\tPizza "XL"\t1,250.5\tExp.\t<b>x</b>\n12/30/2026\tHDFC\tCash\t\t\t500\tTransfer-Out\t\n')
    with g.expect_file_chooser() as f: act('im')
    f.value.set_files(OUT+'/mm.tsv'); g.wait_for_selector('#over .op'); print(g.inner_text('#over').replace('\n',' | ')); g.locator('#over .op').first.click(); g.wait_for_timeout(400); print(g.inner_text('#toast'))
    # sync with second device
    g.go_back(); g.wait_for_timeout(300); act('tab','trans'); act('sub','daily')
    # offline reload
    c.set_offline(True); g.reload(); g.wait_for_selector('#app:not([hidden])'); assert g.locator('.tx',has_text='Chai').count()>=1; c.set_offline(False)
    # light theme
    act('tab','more'); act('go','style'); act('t','light'); g.wait_for_timeout(200); g.go_back(); g.wait_for_timeout(300); act('tab','trans'); shot('light'); act('tab','stats'); act('st','stats'); shot('light2')
    # passcode
    act('tab','more'); act('go','passcode'); P=lambda s:[g.locator(f'#lock [data-k="{x}"]').click() for x in s]; P('1234'); g.wait_for_timeout(100); P('1235'); g.wait_for_timeout(300); assert 'did not match' in g.inner_text('#lock'); P('1234'); g.wait_for_timeout(900); shot('pass'); g.reload(); g.wait_for_selector('#lock .pad'); shot('lock'); P('0000'); g.wait_for_timeout(500); assert 'Wrong' in g.inner_text('#lock'); P('1234'); g.wait_for_timeout(600); assert g.locator('#lock').is_hidden()
    # url shortcut + restore
    g.goto(U+'/?add=expense&amount=120&note=Petrol'); g.wait_for_selector('#lock .pad'); P('1234'); g.wait_for_selector('.page'); assert '120' in g.inner_text('.page'); g.go_back(); g.wait_for_timeout(200); 
    if g.locator('#over .op').count(): g.locator('#over .op').click(); g.wait_for_timeout(300)
    # pay day, balance check, learning
    act('tab','more'); act('go','payday'); act('nb'); g.fill('#f_name','Rent'); g.fill('#f_a','12000'); g.locator('#over form .btn').click(); g.wait_for_timeout(300); act('nb'); g.fill('#f_name','Electricity'); g.locator('#over form .btn').click(); g.wait_for_timeout(300); shot('payday'); g.locator('[role=checkbox][aria-label="Rent paid"]').click(); g.wait_for_timeout(300); g.locator('[role=checkbox][aria-label="Electricity paid"]').click(); g.fill('#f_a','840'); g.locator('#over form .btn').click(); g.wait_for_timeout(300); assert '16,338.50' in T('.page').inner_text(),T('.page').inner_text(); shot('payday2'); g.locator('[role=checkbox][aria-label="Rent paid"]').click(); g.locator('#over .op').click(); g.wait_for_timeout(300); assert '840.00' in T('.page').inner_text(); g.go_back(); g.wait_for_timeout(300)
    act('go','check'); act('fix','acc_cash'); g.fill('#f_r','100'); g.locator('#over form .btn').click(); g.wait_for_selector('#over .op'); print(g.inner_text('#over h2')); shot('check'); g.locator('#over .op').first.click(); g.wait_for_timeout(300); assert '100.00' in g.locator('.page [data-v=acc_cash]').inner_text(); g.go_back(); g.wait_for_timeout(300)
    act('tab','trans'); act('add'); g.wait_for_timeout(300); act('close'); T('[data-i=note]').fill('swiggy order'); g.wait_for_timeout(100); assert 'Food' in g.locator('.page [data-v=cat]').inner_text(); g.go_back(); g.wait_for_timeout(200); g.locator('#over .op').click(); g.wait_for_timeout(300)
    # update popup
    g.evaluate("localStorage.setItem('md_ver','\"1.0.1\"');localStorage.setItem('md_news','\"1.0.1\"')"); g.reload(); g.wait_for_selector('#lock .pad'); P('1234'); g.wait_for_selector('#over h2'); shot('updated'); assert 'Updated to '+VER in g.inner_text('#over'); g.locator('.cancel').click(); g.wait_for_timeout(200); assert g.locator('.nd').count()==1; act('tab','more'); act('go','news'); g.go_back(); g.wait_for_timeout(300); assert g.locator('.nd').count()==0
    # iPad and Mac
    for n,w,h in (('ipadp',834,1194),('ipadl',1194,834),('mac',1440,900)):
        g.set_viewport_size({'width':w,'height':h}); g.wait_for_timeout(200)
        for t in ('trans','stats','accs','more'): 
            act('tab',t); g.wait_for_timeout(250); shot(n+'_'+t); o=g.evaluate("[...document.querySelectorAll('#main,#side,#tabs,.page')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.id)"); assert o==[],(n,t,o)
        act('tab','trans'); g.locator('[data-a=add]:visible').first.click(); g.wait_for_timeout(350); shot(n+'_add'); act('kind','in'); 
        if w>=1100: g.locator('#main .tx').first.click(); g.wait_for_timeout(500); assert g.locator('.page').count()==1 and g.locator('#over').inner_text()=='',(g.locator('.page').count())
        act('back'); g.wait_for_timeout(300)
    g.keyboard.press('q'); g.wait_for_timeout(200); assert g.inner_text('#over')==''; g.keyboard.press('3'); g.wait_for_timeout(100); assert 'Assets' in g.inner_text('#main'); g.keyboard.press('1'); g.keyboard.press('ArrowLeft'); g.wait_for_timeout(100); assert 'Dec 2026' in g.inner_text('#main'); g.keyboard.press('ArrowRight'); g.keyboard.press('n'); g.wait_for_timeout(300); g.keyboard.type('75'); assert '75' in g.inner_text('.page'); g.keyboard.press('Escape'); g.wait_for_timeout(300); g.locator('#over .op').click(); g.wait_for_timeout(300)
    g.set_viewport_size({'width':402,'height':874}); g.wait_for_timeout(200)
    act('tab','more'); act('go','backup')
    with g.expect_file_chooser() as f: act('rs')
    f.value.set_files(OUT+'/b.json'); g.wait_for_selector('#over .op'); g.locator('#over .op').click(); g.wait_for_timeout(600); print(g.inner_text('#toast')); g.go_back(); g.wait_for_timeout(300); act('tab','trans'); assert g.locator('.tx',has_text='Electricity').count()==0
    for w in (320,390,768): 
        g.set_viewport_size({'width':w,'height':780})
        for t in ('trans','stats','accs','more'): act('tab',t); o=g.evaluate("document.querySelector('#main').scrollWidth-document.querySelector('#main').clientWidth"); assert o<=0,(w,t,o)
    b.close()
try: main(); print('ALL OK')
finally: print('errors',errs[:10])
