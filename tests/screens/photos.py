from common import *
with sync_playwright() as p:
    b=p.chromium.launch(); c,g=ctx(b); g.goto(U); g.locator('[data-to=guest]').click(); g.locator('#over .op').last.click(); g.wait_for_timeout(300); g.screenshot(path=OUT+'/ph.png'); g.evaluate("async()=>{const St=await import('/js/store.js');await St.setPref({simple:false})}"); act=lambda a,v=None:g.locator(f'[data-a="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).last.click(); T=lambda s:g.locator(s).last
    act('tab','more'); act('go','curs'); act('nc'); g.fill('#f_code','usd'); g.fill('#f_symbol','$'); g.fill('#f_rate','85'); g.locator('#over form .btn').click(); g.wait_for_timeout(300); g.go_back(); g.wait_for_timeout(300); act('tab','trans')
    # photo + currency + tag
    act('add'); g.wait_for_timeout(300); act('cur'); g.locator('#over .op',has_text='USD').click(); [act('key',k) for k in ['1','0']]; assert '850' in g.inner_text('.page'); act('key','ok'); act('setCat','cat_ex6'); act('setAcc','acc_card'); g.wait_for_timeout(100)
    with g.expect_file_chooser() as f: act('photo')
    f.value.set_files(OUT+'/ph.png'); g.wait_for_selector('.ph-img[src^=data]'); act('tag'); g.locator('#over input').fill('#goa'); g.locator('#over .btn').click(); g.wait_for_timeout(200); g.screenshot(path=OUT+'/s_photo.png'); act('save'); g.wait_for_timeout(400); assert '850.00' in g.inner_text('.tot') and '#goa' in g.inner_text('#main')
    g.locator('.tx').first.click(); g.wait_for_timeout(300); assert '$ 10' in g.inner_text('.page'); act('dup'); g.wait_for_timeout(500); assert g.locator('.page').count()==1; act('save'); g.wait_for_timeout(400); assert '1,700.00' in g.inner_text('.tot'),g.inner_text('.tot')
    # installments
    act('add'); g.wait_for_timeout(300); [act('key',k) for k in ['1','000','0']]; act('key','ok'); act('setCat','cat_ex5'); act('rep'); g.locator('#over .op',has_text='Installments').click(); g.fill('#f_n','3'); g.locator('#over .btn').click(); g.wait_for_timeout(100); act('save'); g.wait_for_timeout(400); assert '1 of 3' in g.inner_text('#main'); act('mon','1'); assert '3,333' not in g.inner_text('#main'); act('sub','cal'); g.wait_for_timeout(300); assert '3,333' in g.inner_text('#main'),g.inner_text('#main')
    b.close()
print('ALL OK'); print('errors',errs)
