from common import *
import re
def shot(g,n): g.wait_for_timeout(350); g.screenshot(path=f'{OUT}/i_{n}.png')
EM=re.compile('[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\u25AB\u21C4\u21A9]')
with sync_playwright() as p:
    b=p.chromium.launch(); c,g=ctx(b); g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); w=lambda ms=350:g.wait_for_timeout(ms); w()
    act=lambda a,v=None:g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).last.click()
    clean=lambda:(lambda t:(_ for _ in ()).throw(AssertionError(EM.findall(t))) if EM.search(t) else None)(g.evaluate("document.body.innerText"))
    # an account made before: emojis stored, one own emoji, one without an icon
    g.evaluate("""async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');const E=['🍜','🧾','🚕','⛽','🔁','📷','🧳','🛍️','🪑','👕','💊','🎉','📚','🎁','📦'];await St.setPref({subcat:true,simple:false});
    await St.write(C.live(St.S,'cat').filter(c=>c.k==='ex').map((c,i)=>({id:c.id,t:'cat',d:{...St.S.recs.get(c.id).d,icon:E[i]}})));await St.save('cat',{k:'ex',name:'Chai & snacks',icon:'🫖',o:20},'c_chai');await St.save('cat',{k:'ex',name:'Zzz',icon:'🦄',o:21},'c_z');await St.save('cat',{k:'ex',name:'Petrol bike',icon:'',par:'cat_ex3',o:22},'c_sub');
    const T=C.today();let n=0;for(const [cat,a,note] of [['cat_ex0',25000,'Lunch'],['cat_ex3',150000,'Petrol'],['c_sub',30000,'Bike petrol'],['c_chai',4000,'Chai'],['c_z',900,'Odd'],['cat_ex5',500000,'Lens'],['cat_ex11',90000,''],['cat_ex4',29900,'YouTube']])await St.save('tx',{k:'ex',a,acc:'acc_cash',cat,date:T,note,c:n++});await St.save('tx',{k:'in',a:2500000,acc:'acc_bank',cat:'cat_in0',date:T,note:'Shoot',c:n++});await St.save('tx',{k:'tr',a:100000,acc:'acc_bank',to:'acc_cash',date:T,c:n++});await St.save('bud',{cat:'cat_ex0',a:500000},'b1').catch(()=>0)}"""); w(600)
    act('tab','trans'); w(); clean(); shot(g,'home'); assert g.locator('.tx svg.ci').count()>=10
    act('tab','stats'); w(); clean(); shot(g,'stats'); g.locator('#main [data-a=catStat]').first.click(); w(); clean(); shot(g,'cat'); g.go_back(); w()
    act('tab','trans'); act('add'); w(); act('key','5'); act('key','ok'); w(); clean(); shot(g,'pick'); act('setCat','cat_ex3'); w(); clean(); shot(g,'sub'); act('setCat','c_sub'); w(); act('setAcc','acc_bank'); w(); clean(); shot(g,'entry')
    assert 'Refundable' not in g.locator('.page').last.locator('.ef',has_text='Amount').inner_text(); bx=lambda t:g.locator('.page .chip',has_text=t).last.bounding_box(); print([round(bx(t)['y']) for t in ('Work','Tag','Refundable')],round(bx('Refundable')['x']+bx('Refundable')['width']))
    act('fld','rf'); w(); act('key','2'); act('key','ok'); w(); assert g.locator('[data-v=rf]').last.get_attribute('aria-pressed')=='true'; shot(g,'rf'); act('save'); w(600)
    act('tab','more'); act('go','catsEx'); w(); clean(); shot(g,'cats'); act('nc'); w(); shot(g,'new'); g.fill('#f_name','Coffee'); g.locator('[data-ic=coffee]').click(); g.locator('#over form .btn:not(.o)').click(); w(500); assert g.evaluate("async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');return C.live(St.S,'cat').find(c=>c.name==='Coffee').icon}")=='coffee'
    act('ed','cat_ex5'); w(); assert g.locator('.pick [aria-checked=true]').get_attribute('data-ic')=='camera'; shot(g,'edit'); g.locator('#over form .btn:not(.o)').click(); w(); g.go_back(); w(); g.locator('[data-a=go]',has_text='Budget').last.click(); w(); clean(); shot(g,'bud'); g.go_back(); w(); act('tab','trans'); w()
    act('tab','trans'); act('go','filter') if g.locator('[data-v=filter]').count() else None; w(); shot(g,'filter')
    for n,W,H in (('mac',1440,900),('ipad',834,1194),('se',320,640)):
        g.set_viewport_size({'width':W,'height':H}); shot(g,n); assert g.evaluate("document.documentElement.scrollWidth<=innerWidth")
    g.reload(); w(900); act('add'); w(); act('fld','cat'); shot(g,'sepick'); act('close'); shot(g,'seentry')
    g.evaluate("document.documentElement.dataset.theme='light'"); g.set_viewport_size({'width':402,'height':874}); act('fld','cat'); shot(g,'light')
    print('ALL OK'); b.close()
print('errors',errs[:8])
