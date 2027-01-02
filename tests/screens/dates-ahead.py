from common import *
import datetime as dt
def shot(g,n): g.wait_for_timeout(350); g.screenshot(path=f'{OUT}/u_{n}.png')
with sync_playwright() as p:
    b=p.chromium.launch(); c,g=ctx(b); g.clock.install(time=dt.datetime(2027,1,1,21,0)); g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); w=lambda ms=350:g.wait_for_timeout(ms); w()
    act=lambda a,v=None:g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).last.click(); M=lambda:g.inner_text('#main')
    g.evaluate("""async()=>{const St=await import('/js/store.js');await St.save('tx',{k:'ex',a:2000,acc:'acc_bank',cat:'cat_ex0',date:'2027-01-01',c:1});await St.save('tx',{k:'ex',a:448100,acc:'acc_card',cat:'cat_ex11',note:'Hotel EMI',date:'2027-01-23',c:2})}"""); w(600)
    T='4,501.00'
    def look(has,n):
        act('tab','trans'); act('sub','daily'); w(); t=M(); assert ('Hotel' in t)==has and (T in t)==has,t[:300]; shot(g,'daily'+n)
        act('sub','cal'); w(); t=M(); assert '4,481' in t and (T in t)==has,t[:400]; shot(g,'cal'+n); act('sub','month'); w(); assert (T in M())==has; act('sub','sum'); w(); assert (T in M())==has; act('sub','daily')
        act('tab','stats'); w(); assert ('Social Life' in M())==has; act('tab','accs'); act('acc','acc_card'); w(); assert ('Hotel' in g.locator('.page').last.inner_text())==has; g.go_back(); w()
    look(False,'0')
    act('tab','trans'); act('sub','cal'); w(); g.locator('#main button',has_text='4,481').first.click(); w(); assert 'Hotel EMI' in g.locator('.page').last.inner_text(); shot(g,'day'); g.go_back(); w()
    # saving one for later says when it shows
    act('sub','daily'); act('add'); w(); [act('key',k) for k in '50']; act('key','ok'); w(); act('setCat','cat_ex0'); w(); act('setAcc','acc_cash'); w(); g.locator('.page input[type=date]').last.fill('2027-01-15'); g.locator('.page input[type=date]').last.dispatch_event('change') if 0 else None; w(); g.locator('.page [data-a=save]').last.click(); w(); t=g.inner_text('#toast'); print('toast',t); assert 'It shows on 15 Jan' in t
    g.locator('#main [data-a=mon], #main .mon button').last.click(); w(); print(M()[-120:].replace('\n',' | '))
    T='4,551.00'; g.clock.set_fixed_time(dt.datetime(2027,1,23,9,0)); g.reload(); g.wait_for_selector('#app:not([hidden])'); w(900); look(True,'23')
    assert g.evaluate("getComputedStyle(Object.assign(document.body.appendChild(document.createElement('div')),{className:'veil'})).backgroundColor")=='rgba(0, 0, 0, 0)'; shot(g,'veil'); print('ALL OK'); b.close()
print('errors',errs[:8])
