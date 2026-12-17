"""Pack cards must never show legacy artwork while the selected shade loads."""
import asyncio
from playwright.async_api import async_playwright, expect

PACKS = [('3 PACK COTTON ESSENTIALS', 'three'), ('9 PACK FOUNDATION SET', '9'), ('12 PACK THE FULL KIT', '12')]

async def main():
 async with async_playwright() as p:
  browser = await p.chromium.launch(headless=True)
  for width, height in [(1280,1800),(390,844)]:
   page = await browser.new_page(viewport={'width':width,'height':height})
   errors=[]
   page.on('pageerror',lambda e: errors.append(str(e)))
   release=asyncio.Event()
   async def hold(route):
    await release.wait()
    await route.continue_()
   await page.route('**/images/packs/*-card-chocolate.webp', hold)
   try:
    await page.goto('http://localhost:8080/packs',wait_until='domcontentloaded')
    for title,prefix in PACKS:
     card=page.get_by_role('article',name=title,exact=True)
     await expect(card.get_by_role('button',name='Preview Chocolate',exact=True)).to_have_attribute('aria-pressed','true')
     await expect(card.get_by_role('img')).to_have_attribute('src',f'/images/packs/{prefix}-cotton-shapes-card-chocolate.webp')
     await expect(card.locator('img[src="/images/pack-3.webp"], img[src="/images/pack-all3.webp"]')).to_have_count(0)
    first=page.get_by_role('article',name=PACKS[0][0],exact=True)
    await first.screenshot(path=f'/tmp/browser/pack-flash/slow-{width}.png')
    print(f'{width}: delayed photos show no unrelated artwork')
    release.set()
    for title,prefix in PACKS:
     card=page.get_by_role('article',name=title,exact=True)
     await card.scroll_into_view_if_needed()
     await expect(card.get_by_role('img')).not_to_have_js_property('naturalWidth',0)
    await first.get_by_role('button',name='Preview Nude',exact=True).hover()
    await expect(first.get_by_role('img')).to_have_attribute('src','/images/packs/three-cotton-shapes-card-nude.webp')
    await page.get_by_role('heading',name='Packs',exact=True).hover()
    await expect(first.get_by_role('img')).to_have_attribute('src','/images/packs/three-cotton-shapes-card-chocolate.webp')
    await first.get_by_role('button',name='Preview Mocha',exact=True).click()
    await page.get_by_role('heading',name='Packs',exact=True).hover()
    await expect(first.get_by_role('img')).to_have_attribute('src','/images/packs/three-cotton-shapes-card-mocha.webp')
    await page.reload(wait_until='domcontentloaded')
    first=page.get_by_role('article',name=PACKS[0][0],exact=True)
    await expect(first.get_by_role('img')).to_have_attribute('src','/images/packs/three-cotton-shapes-card-chocolate.webp')
    await expect(first.get_by_role('img')).not_to_have_js_property('naturalWidth',0)
    await first.screenshot(path=f'/tmp/browser/pack-flash/loaded-{width}.png')
    await page.goto('http://localhost:8080/',wait_until='domcontentloaded')
    footer=page.get_by_role('contentinfo')
    await expect(footer.get_by_role('link',name='Packs',exact=True)).to_be_visible()
    await footer.get_by_role('link',name='Packs',exact=True).click()
    await expect(page.get_by_role('heading',name='Packs',exact=True)).to_be_visible()
    await expect(page.get_by_role('article',name=PACKS[0][0],exact=True).get_by_role('img')).to_have_attribute('src','/images/packs/three-cotton-shapes-card-chocolate.webp')
    print(f'{width}: reload, navigation, hover preview and clicked shade passed; errors={errors}')
    assert not errors,errors
   except Exception:
    print(await page.locator('body').aria_snapshot())
    await page.screenshot(path=f'/tmp/browser/pack-flash/failure-{width}.png')
    raise
   finally: await page.close()
  await browser.close()
asyncio.run(main())
