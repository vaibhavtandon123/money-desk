from common import *
# Every screen at the largest and smallest text: nothing wider than the phone, no cut buttons, and no date written another way
SEED="""async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js');const T=C.today(),s=(t,d,i)=>St.save(t,d,i);await St.setPref({subcat:true,simple:false});
await s('acc',{grp:'grp_person',name:'Asha',o:1},'mum');await s('acc',{grp:'grp_person',name:'Anil Kumar',o:2},'pg');await s('acc',{grp:'grp_invest',name:'Mutual Funds',o:3},'mf');
const t=(x,c)=>s('tx',{date:T,c,...x});await t({k:'adj',a:5000000,acc:'acc_bank',note:'Opening balance'},1);await t({k:'adj',a:20000050,acc:'mf'},2);await t({k:'ex',a:58500,acc:'acc_bank',cat:'cat_ex0',note:'Lunch with the crew at Pune'},3);await t({k:'ex',a:150000,acc:'acc_card',cat:'cat_ex3',note:'Petrol',tags:['trip']},4);await t({k:'tr',a:370100,acc:'acc_card',to:'mum',note:'Smart switches'},5);await t({k:'tr',a:1500000,acc:'pg',to:'acc_bank'},6);await t({k:'in',a:2500000,acc:'acc_bank',cat:'cat_in0',client:'Acme Studio',note:'Interior shoot'},7);
await s('rep',{sub:1,start:C.addDays(T,9),freq:'m1',tpl:{k:'ex',a:29900,acc:'acc_card',cat:'cat_ex4',note:'YouTube Premium'}})}"""

MEAS="""()=>{const r=[],root=document.querySelector('#over').children.length?document.querySelector('#over'):([...document.querySelectorAll('.page')].pop()||document.querySelector('#main'));
if(document.documentElement.scrollWidth>innerWidth)r.push('WIDE');
root.querySelectorAll('.scr').forEach(e=>{if(e.scrollWidth>e.clientWidth+1)r.push('SIDE '+(e.scrollWidth-e.clientWidth))});
root.querySelectorAll('.btn,h1,.num,.subt button,.seg button,.kinds button,#tabs button,.ef .l,.fld label').forEach(e=>{if(!e.closest('.cal,svg')&&e.clientWidth&&e.scrollWidth>e.clientWidth+1)r.push('CUT '+e.textContent.slice(0,24));const b=e.getBoundingClientRect();if(b.width&&(b.right>innerWidth+1||b.left<-1)&&!e.closest('.sugs'))r.push('OUT '+e.textContent.slice(0,24))});
const m=root.innerText.match(/\\b\\d{1,2}[\\/.]\\d{1,2}([\\/.]\\d{2,4})?\\b(?!\\.\\d)|\\b\\d{2}\\.\\d{4}\\b|\\b\\d{4}-\\d{2}-\\d{2}\\b/g)||[];m.filter(x=>/[\\/-]/.test(x)||/^\\d{2}\\.\\d{4}$/.test(x)).forEach(x=>r.push('DATE '+x));return [...new Set(r)]}"""
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch(); n=0
    for W,H,k in ((402,874,1.35),(360,740,1.35),(402,874,.9),(834,1194,1.35),(1440,900,1.35)):
        c,g=ctx(b); g.set_viewport_size({'width':W,'height':H}); g.add_init_script(f"addEventListener('DOMContentLoaded',()=>{{const o=document.createElement('style');o.textContent='html{{font-size:{16*k}px!important}}';document.head.append(o)}})")
        g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); w=lambda ms=250:g.wait_for_timeout(ms); w(); g.evaluate(SEED); w(600)
        names=[x for x in g.evaluate("async()=>Object.keys((await import('/js/pages.js')).P)") if x not in ('setup','choose','catStat','day','sub','quick','pick','photo','list','workTotals','passcode','excel','importX','sub','deposit','depBack','accForm','accDel')]
        def check(nm):
            global n; w(320); r=g.evaluate(MEAS); n+=1; g.screenshot(path=f'{OUT}/ts_{W}_{k}_{nm}.png')
            if r: bad.append(f'{W} x{k} {nm}: '+' ; '.join(r)); print(bad[-1][:300])
        for t,s in (('trans','daily'),('trans','cal'),('trans','month'),('trans','sum'),('trans','memo'),('stats',''),('accs',''),('more','')):
            g.locator(f'[data-a=tab][data-v={t}]').last.click(); w(80)
            if s: g.locator(f'[data-a=sub][data-v={s}]').click()
            check(t+s)
        for x in names:
            g.evaluate("async n=>{const {P}=await import('/js/pages.js');n==='account'?P.account('acc_card'):P[n]()}",x); check(x); g.goto(U); g.wait_for_selector('#app:not([hidden])'); w(200)
        g.evaluate("import('/js/entry.js').then(m=>m.openEntry({}))"); check('entry'); g.goto(U); g.wait_for_selector('#app:not([hidden])'); w(200)
        g.evaluate("()=>{import('/js/ui.js').then(U=>U.form('Paid',[{n:'date',l:'Date',t:'date',v:'2027-01-05'},{n:'a',l:'Amount',t:'money'}]))}"); w(); assert 'Tue, 5 Jan 2027' in g.inner_text('#over'),g.inner_text('#over'); g.fill('#f_date','2027-09-30'); assert 'Thu, 30 Sep 2027' in g.inner_text('#over'); check('form'); c.close()
    # the app itself reads the size of the device
    c,g=ctx(b); g.goto(U); g.wait_for_selector('.abox'); assert g.evaluate("document.documentElement.style.fontSize")=='16px'
    r=g.evaluate("async()=>{const {textSize}=await import('/js/size.js'),o=window.getComputedStyle,f=[];for(const px of [10,16,20,40]){window.getComputedStyle=()=>({fontSize:px+'px'});textSize();f.push(document.documentElement.style.fontSize)}window.getComputedStyle=o;return f}"); print(r); assert r==['14.4px','16px','20px','21.6px']
    print('screens',n); b.close()
assert not bad,bad
print('ALL OK'); print('errors',errs[:8]); assert not errs
