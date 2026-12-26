from playwright.sync_api import sync_playwright
from pathlib import Path
import json
src=Path('legacy_empires_v090.html').read_text(); results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(320,720),(390,844),(760,900),(1366,768),(1920,1080)]:
  page=b.new_page(viewport={'width':w,'height':h}); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(src,timeout=20000); page.get_by_role('button',name='고려 왕조 시작').click(); tabs=page.locator('nav button').all_text_contents()[:-1]; over=[]; broken=[]
  for t in tabs:
   page.locator('nav').get_by_role('button',name=t,exact=True).click(); sw=page.evaluate('document.documentElement.scrollWidth');
   if sw>w: over.append([t,sw])
   bad=page.evaluate('Array.from(document.images).filter(i=>i.complete&&!i.naturalWidth).length');
   if bad: broken.append([t,bad])
  page.get_by_role('button',name='다음 계절',exact=True).first.click(); results.append(dict(width=w,height=h,tabs=len(tabs),overflow=over,broken=broken,errors=errors,season='1184년 여름' in page.locator('body').inner_text())); page.close()
 b.close()
print(json.dumps(results,ensure_ascii=False,indent=2))
