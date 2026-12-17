import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.ADKINS_PLAYWRIGHT || 'playwright-core');
const root = fileURLToPath(new URL('../',import.meta.url));
const destination = join(root,'artifacts','screenshots');
const base = `http://127.0.0.1:${process.env.ADKINS_PORT || 4181}/#/`;
assert.equal((await fetch(base.split('#')[0])).status,200,'Run npm start before browser QA.');
const executablePath = [process.env.ADKINS_CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(value => value && existsSync(value));
const browser = await chromium.launch({ executablePath, headless: true, args:['--disable-gpu'] });
await mkdir(destination,{recursive:true});
try {
  const page = await browser.newPage({ viewport:{width:1440,height:900}, deviceScaleFactor:1, locale:'en-US' });
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  page.on('console',message => { if (message.type() === 'error') errors.push(message.text() + ' ' + message.location().url); });
  page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  const button = name => page.getByRole('button',{name,exact:true});
  const link = name => page.getByRole('link',{name,exact:true});
  const open = async path => {
    await page.goto(base+path);
    await page.locator('#content h1').waitFor();
  };
  const capture = async name => {
    await page.evaluate(async () => { window.scrollTo(0,0); await Promise.all([...document.images].filter(img=>img.loading !== 'lazy').map(img=>img.decode().catch(()=>{}))); });
    await page.waitForFunction(()=>!document.querySelector('#notice.active'));
    await page.screenshot({path:join(destination,name+'.jpg'),type:'jpeg',quality:90,animations:'disabled'});
  };
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('adkins-materials-demo.v1')||'null'));
  const reserved = (record,id) => record.orders.filter(order=>['reserved','picking','ready'].includes(order.status))
    .flatMap(order=>order.allocations).filter(line=>line.id === id).reduce((sum,line)=>sum+line.qty,0);
  const physical = (record,id) => record.positions.filter(pos=>pos.id === id).reduce((sum,pos)=>sum+pos.qty,0);
  const waitText = async (selector, text) => page.locator(selector).filter({hasText:text}).waitFor();
  const orderRoute = id => 'control/orders?id='+encodeURIComponent(id);
  const stage = async (name,status) => { await button(name).click(); await waitText('.detail .badge',status); };

  await open('');
  await page.setViewportSize({width:1920,height:1080});
  await capture('01-home-desktop-1920');
  await page.setViewportSize({width:1440,height:900});
  await open('catalog');
  assert.equal(await page.locator('.product-media img').evaluateAll(images => images.every(img => {
    const picture = img.getBoundingClientRect();
    const wrapper = img.parentElement.getBoundingClientRect();
    return picture.bottom <= wrapper.bottom + 1 && picture.top >= wrapper.top - 1;
  })),true);
  await capture('02-catalog-1440');
  await page.getByRole('textbox',{name:'Product name or SKU'}).fill('GRV-075');
  assert.equal(await page.locator('.product').count(),1);
  await open('calculator');
  assert.match(await page.locator('.calc-result h2').innerText(),/3/);
  await capture('03-calculator-1440');
  await button('Add estimate to cart').click();
  await page.getByLabel('Jobsite address').fill('San Antonio, TX demo site');
  await capture('04-checkout-1440');
  await button('Save demo request').click();
  await page.getByRole('heading',{name:/Order AM-\d+ saved/}).waitFor();
  const before = await state();
  const first = before.orders[0].id;
  await capture('05-order-created-1440');
  await link('Open in Control').click();
  await stage('Confirm & reserve','Reserved');
  assert.equal(reserved(await state(),'GRV-075'),reserved(before,'GRV-075')+3);
  assert.equal(physical(await state(),'GRV-075'),physical(before,'GRV-075'));
  await link('B-02 · GRV-075').click();
  await page.getByRole('heading',{name:'Yard map'}).waitFor();
  await waitText('#cell-detail',first);
  await capture('08-warehouse-1440');
  await page.getByRole('button',{name:/Bin C-03/}).focus();
  await page.keyboard.press('Enter');
  await waitText('#cell-detail','Rebar');
  await open(orderRoute(first));
  await stage('Start preparation','Order preparation');
  await stage('Mark ready','Ready for dispatch');
  assert.equal(await button('Dispatch order').isDisabled(),true);
  await capture('07-orders-1440');
  await open('control/logistics?id='+encodeURIComponent(first));
  await capture('09-logistics-1440');
  await page.getByRole('combobox',{name:'Truck',exact:true}).selectOption('T-02');
  await button('Assign').click();
  await waitText('#notice','Truck assigned.');
  await open(orderRoute(first));
  await stage('Dispatch order','In transit');
  const shipped = await state();
  assert.equal(physical(shipped,'GRV-075'),physical(before,'GRV-075')-3);
  assert.equal(reserved(shipped,'GRV-075'),reserved(before,'GRV-075'));
  assert.equal(shipped.movements.filter(item=>item.order === first && item.reason === 'Dispatch').length,1);
  assert.equal(await button('Dispatch order').count(),0);
  await stage('Confirm delivery','Completed');
  await page.reload();
  await waitText('.detail .badge','Completed');
  await open('business/orders?id='+encodeURIComponent(first));
  await waitText('.detail .badge','Completed');
  const download = page.waitForEvent('download');
  await button('Export CSV').click();
  assert.match((await download).suggestedFilename(),/\.csv$/);
  await capture('06-business-1440');
  await open('control');
  await capture('10-control-1440');
  await open('calculator');
  await button('Add estimate to cart').click();
  await page.getByLabel('Jobsite address').fill('Schertz, TX demo site');
  await button('Save demo request').click();
  await page.getByRole('heading',{name:/Order AM-\d+ saved/}).waitFor();
  const second = (await state()).orders[0].id;
  await link('Open in Control').click();
  await stage('Confirm & reserve','Reserved');
  await button('Cancel order').click();
  await button('Confirm').click();
  await waitText('.detail .badge','Canceled');
  assert.equal(physical(await state(),'GRV-075'),physical(shipped,'GRV-075'));
  assert.equal(reserved(await state(),'GRV-075'),reserved(shipped,'GRV-075'));
  console.log('QA checkpoint passed.');

  await open('catalog');
  await page.getByRole('textbox',{name:'Product name or SKU'}).fill('BASE-075');
  await button('Add to cart').click();
  await waitText('#notice','Material added.');
  const responsive = [];
  const paths = ['', 'catalog','calculator','cart','business','business/catalog','control','control/orders',
    'control/stock','control/warehouse','control/purchases','control/logistics','control/analytics'];
  for (const [width,height] of [[1920,1080],[1440,900],[768,1024],[390,844]]) {
    await page.setViewportSize({width,height});
    for (const path of paths) {
      await open(path);
      const size = await page.evaluate(() => ({width:innerWidth, scroll:document.documentElement.scrollWidth}));
      assert.ok(size.scroll <= size.width,`${path || 'Home'}: ${size.scroll} > ${size.width}`);
      responsive.push({width,height,path:path||'home',scrollWidth:size.scroll});
    }
    if (width === 768) { await open('control/warehouse'); await capture('11-warehouse-tablet-768'); }
    if (width === 390) {
      await open(''); await capture('12-home-mobile-390');
      await open('catalog'); await capture('13-catalog-mobile-390');
      await open('control'); await capture('14-control-mobile-390');
    }
  }
  await page.setViewportSize({width:1440,height:900});
  await open('business/objects?id=object-1');
  await link('Choose materials').click();
  await page.getByRole('row').filter({hasText:'BASE-075'}).getByRole('button',{name:'Add',exact:true}).click();
  await waitText('#notice','Material added.');
  await link('Review request').click();
  assert.equal(await page.locator('select[name="site"]').inputValue(),'object-1');
  await button('Save demo request').click();
  await page.getByRole('heading',{name:/Order AM-\d+ saved/}).waitFor();
  const b2b = (await state()).orders[0];
  assert.equal(b2b.channel,'business');
  assert.equal(b2b.site,'object-1');
  assert.equal(b2b.lines[0].price,Math.round(48*.94*100)/100);
  console.log('QA checkpoint passed.');
  assert.equal(errors.length,0,errors.join('\n'));
  const mediaAssets = /\/assets\/hero\/hero-(desktop|mobile)(-end)?\.(mp4|webp)$/;
  await page.route(mediaAssets, route => route.abort());
  await page.goto(base.split('#')[0],{waitUntil:'load'});
  await page.locator('.cinematic').waitFor();
  await page.waitForFunction(() => document.querySelector('.cinematic video').error !== null, {}, { timeout: 6000 });
  assert.equal(await page.locator('.cinematic-video-ready').count(),0);
  assert.equal(await link('Explore materials').isVisible(),true);
  await page.unroute(mediaAssets);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();
  await page.evaluate(() => window.scrollTo(0,160));
  assert.equal(await page.locator('.cinematic video').getAttribute('src'),null);
  await open('control');
  await button('Reset demo').click();
  await button('Confirm').click();
  await waitText('#notice','Sample data restored.');
  assert.equal(await state(),null);
  await writeFile(join(root,'artifacts','browser-qa.json'),JSON.stringify({
    browser:browser.version(), responsive, consoleErrorsBeforeFaultInjection:0, steps:'checkout → reserve → pick → assign → ship → complete, B2B checkout, CSV, reload, cancel, reset, media failure, reduced motion'
  },null,2));
  console.log('QA checkpoint passed.');
} finally {
  await browser.close();
}
