from common import *
T="C.today()"
R={'card pay=text':"s('acc',{grp:'grp_card',name:'A',settle:5,pay:'zz',limit:'zz',o:1},'cx')",'rep ok':"s('rep',{sub:1,start:C.addDays(T,2),freq:'m1',tpl:{k:'ex',a:500,acc:'acc_cash',cat:'cat_ex0',note:'x'}},'rx')",'emi no start':"s('acc',{grp:'grp_person',name:'P',o:1,emi:[{id:'e1',name:'Y',a:10000,n:5,done:1,paid:1,acc:'acc_card',start:T}]},'px')",
'bill':"s('bill',{name:'B',a:5000,day:5,ev:1,start:T.slice(0,7),cat:'cat_ex0',acc:'acc_cash'},'bx')",'tx bad kind':"s('tx',{k:'zz',a:'abc',acc:'acc_cash',date:T},'b1')",'tx no date':"s('tx',{k:'ex',a:100,acc:'acc_cash'},'b2')",'tx null amount':"s('tx',{k:'ex',a:null,acc:'nope',date:T,cat:'nope'},'b3')",'rep no freq':"s('rep',{tpl:{k:'ex',a:5}},'b4')",'rep no tpl':"s('rep',{start:T,freq:'m1'},'b5')",'group empty':"s('grp',{},'b6')",'acc empty':"s('acc',{},'b7')",'cat empty':"s('cat',{},'b8')",'memo empty':"s('memo',{},'b9')",'bud empty':"s('bud',{},'b10')",'html name':"s('acc',{grp:'grp_bank',name:'<img src=x class=pwn>',o:1},'h')"}
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,js in R.items():
        c=b.new_context(viewport={'width':402,'height':874}); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:90])); g.on('console',lambda m:er.append(m.text[:150]) if m.type=='error' else None)
        g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); g.wait_for_timeout(200)
        try: g.evaluate("async()=>{const C=await import('/js/core.js'),St=await import('/js/store.js'),T=C.today(),s=(t,d,i)=>St.save(t,d,i);await "+js+"}")
        except Exception as e: er.append('SAVE '+str(e)[:90])
        g.wait_for_timeout(250); g.reload(); g.wait_for_timeout(900); op=g.locator('#app:not([hidden])').count()
        tabs=[]
        if op:
            for t in ('trans','stats','accs','more'): g.evaluate("t=>document.querySelector(`[data-a=tab][data-v=${t}]`).click()",t); g.wait_for_timeout(120); tabs.append(len(g.inner_text('#main')))
        print(('OPENS ' if op else 'BLOCKED'),n,tabs,er[:2]); bad+=[] if op and not er and min(tabs)>40 else [n]; c.close()
    b.close()
assert not bad,bad
print('ALL OK'); print('errors',errs)
