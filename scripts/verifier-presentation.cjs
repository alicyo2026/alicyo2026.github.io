const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium, devices } = require('playwright');

async function main() {
  const url = process.argv[2] || 'http://127.0.0.1:8414/';
  const browser = await chromium.launch({
    ...(process.env.ED_CHROMIUM_PATH ? {executablePath:process.env.ED_CHROMIUM_PATH} : {}),
    args:['--no-sandbox']
  });
  const errors = [];
  try {
    const mobile = await browser.newContext({...devices['iPhone 13'],acceptDownloads:true});
    await mobile.addInitScript(()=>{if(!localStorage.getItem('edVotes')) localStorage.setItem('edVotes',JSON.stringify({0:'Validé',19:'À modifier',45:'En réserve'}));});
    const page = await mobile.newPage();
    page.on('pageerror',err=>errors.push(err.message));
    page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url());});
    await page.goto(url,{waitUntil:'networkidle'});
    assert.equal(await page.locator('#grid .item').count(),59);
    assert.equal(await page.locator('#grid .placeholder').count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    assert.equal(await page.locator('[data-ref="ED-H-001"] .vote').inputValue(),'Validé');
    assert.equal(await page.locator('[data-ref="ESS-S-001"] .vote').inputValue(),'À modifier');
    await page.getByRole('link',{name:'Découvrir la collection RECOVERY'}).click();
    assert.equal(await page.locator('#grid .item').count(),5);
    await page.locator('[data-ref="REC-S-001"] .tile').click();
    assert.equal(await page.locator('#modal').evaluate(d=>d.open),true);
    await page.locator('#large').evaluate(e=>e.decode());
    assert.match(await page.locator('#open-original').getAttribute('href'),/REC-S-001/);
    await page.locator('#modal button').click();
    await page.getByRole('button',{name:'Tout',exact:true}).click();
    await page.locator('#model-search').fill('snapback');
    assert.equal(await page.locator('#grid .item').count(),1);
    assert.equal(await page.locator('#grid .item').getAttribute('data-ref'),'ESS-C-002');
    await page.locator('.vote').selectOption('Validé');
    await page.reload({waitUntil:'networkidle'});
    assert.equal(await page.locator('[data-ref="ESS-C-002"] .vote').inputValue(),'Validé');
    await page.locator('#show-concepts').check();
    assert.equal(await page.locator('#grid .item').count(),72);
    assert.equal(await page.locator('#grid .placeholder').count(),13);
    await page.locator('[data-ref="ED-H-001"] .buy').click();
    assert.equal(await page.locator('#qty').textContent(),'1');
    await page.locator('#open-cart').click();
    assert.match(await page.locator('#basket').textContent(),/Hoodie URBAN 001.*Aucun paiement/s);
    await page.locator('[data-remove="0"]').click();
    assert.equal(await page.locator('#qty').textContent(),'0');
    await page.locator('#basket form button').click();
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#export').click()]);
    assert.equal(download.suggestedFilename(),'Avis-Eloan.txt');
    assert.match(fs.readFileSync(await download.path(),'utf8'),/ESS-C-002 · Casquette Snapback : Validé/);
    assert.deepEqual(errors,[]);
    const desktop = await browser.newPage({viewport:{width:1440,height:950}});
    await desktop.goto(url,{waitUntil:'load'});
    const images = await desktop.locator('#grid img').evaluateAll(async arr=> {
      await Promise.all(arr.map(img=>{img.loading='eager'; return img.decode();}));
      return arr.map(img=>img.naturalWidth);
    });
    assert.equal(images.length,59);
    assert.ok(images.every(n=>n>0));
    console.log('PASS : 59 galeries, 13 concepts séparés, mobile sans débordement, filtres, recherche, zoom, avis migrés et exportés, panier test, images chargées.');
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exit(1);});
