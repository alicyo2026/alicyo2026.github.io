const { chromium, webkit, devices } = require('playwright');
const engineName = process.env.ELOAN_ENGINE || 'chromium';
const baselineUrl = process.env.ELOAN_BASELINE_URL;
const siteUrl = process.env.ELOAN_TEST_URL || 'http://127.0.0.1:8911/';

if (!baselineUrl || !['chromium', 'webkit'].includes(engineName)) {
  throw new Error('Renseigner ELOAN_BASELINE_URL et choisir chromium ou webkit dans ELOAN_ENGINE.');
}
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');

(async () => {
  const engine = engineName === 'webkit' ? webkit : chromium;
  const browser = await engine.launch(engine === chromium ? {executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium', args:['--no-sandbox']} : {});
  try {
    for (const [label, viewport] of Object.entries({desktop:{width:1440,height:900}, mobile:{width:390,height:844}, compact:{width:320,height:740}, landscape:{width:844,height:390}})) {
      const context = await browser.newContext({...(label === 'desktop' ? {} : devices['iPhone 13']), viewport, deviceScaleFactor:1, acceptDownloads:true});
      await context.addInitScript(() => { if (!localStorage.getItem('edVotes')) localStorage.setItem('edVotes', '{"0":"En réserve"}'); });
      const old = await context.newPage();
      const page = await context.newPage();
      const issues = [];
      page.on('pageerror', e => issues.push(e.message));
      page.on('console', m => { if (m.type()==='error') issues.push(m.text() + ' (' + m.location().url + ')'); });
      page.on('requestfailed', r => issues.push(r.failure().errorText + ' ' + r.url()));
      page.on('response', r => { if (r.status()>=400) issues.push(r.status() + ' ' + r.url()); });
      await old.goto(baselineUrl);
      const response = await page.goto(siteUrl);
      assert.equal(response.status(),200);
      const get = p => p.locator('article').evaluateAll(cards => cards.map(c => [
        ...Array.from(c.querySelectorAll('h3,.price,p,small,label,option'), n => n.textContent),
        Boolean(c.querySelector('img'))
      ]));
      assert.deepEqual(await get(page),await get(old));
      assert.equal(await page.locator('article').count(),39);
      assert.equal(await page.locator('article img').count(),24);
      assert.equal(await page.getByLabel('Avis Eloan').first().inputValue(),'En réserve');
      await page.evaluate(async () => {
        for (const img of document.querySelectorAll('img[src]')) {
          img.loading = 'eager';
          await img.decode();
        }
      });
      const geometry = p => p.evaluate(() => ({
        width:document.documentElement.clientWidth, scroll:document.documentElement.scrollWidth,
        layout:[...document.querySelectorAll('header,.hero,nav,article')].map(e=>{
          const {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height];
        })
      }));
      assert.deepEqual(await geometry(page),await geometry(old));
      const {width,scroll}=await geometry(page);
      const placements = await page.locator('img[src]').evaluateAll(images => images.map(image => image.getAttribute('src')));
      assert.equal(new Set(placements).size,8);
      const expectedSizes = ['S','M','L','XL','XXL'];
      const sizeSelectors = await page.locator('article select:not([aria-label])').evaluateAll(selects =>
        selects.map(select => [...select.options].map(option => option.value)));
      assert.ok(sizeSelectors.length > 0);
      for (const choices of sizeSelectors) assert.deepEqual(choices, expectedSizes);
      assert.equal(width,scroll);
      await page.locator('.discover').click();
      assert.equal(new URL(page.url()).hash,'#collections');
      const filters = await page.locator('nav button').allTextContents();
      assert.deepEqual(filters,await old.locator('nav button').allTextContents());
      for (const filter of filters) {
        for (const tab of [old,page]) await tab.locator('nav').getByRole('button',{name:filter,exact:true}).click();
        assert.deepEqual(await get(page),await get(old));
      }
      await page.locator('nav').getByRole('button',{name:'Tout',exact:true}).click();
      for (const path of new Set(placements.slice(2))) {
        await page.locator('article img[src=' + JSON.stringify(path) + ']').first().click();
        assert.equal(await page.locator('#modal').evaluate(d=>d.open),true);
        assert.equal(await page.locator('#large').getAttribute('src'),path);
        await page.locator('#large').evaluate(i=>i.decode());
        await page.locator('#modal button').click();
      }
      await page.getByLabel('Avis Eloan').first().selectOption('Validé');
      await page.reload();
      assert.equal(await page.getByLabel('Avis Eloan').first().inputValue(),'Validé');
      const download = page.waitForEvent('download');
      await page.getByRole('button',{name:'Exporter les avis d’Eloan'}).click();
      const file = await download;
      assert.equal(file.suggestedFilename(),'Avis-Eloan.txt');
      const exported = await fs.readFile(await file.path(),'utf8');
      assert.equal(exported.split('\n').length,39);
      assert.ok(exported.startsWith('Hoodie URBAN 001 : Validé\n'));
      await page.locator('main > button').first().click();
      assert.equal(await page.locator('article').count(),4);
      const duo = page.locator('article').first();
      await duo.locator('select:not([aria-label])').nth(0).selectOption('M');
      await duo.locator('select:not([aria-label])').nth(1).selectOption('XL');
      await duo.locator('.buy').click();
      assert.equal(await page.locator('#qty').textContent(),'1');
      await page.getByRole('button',{name:/Panier test/}).click();
      assert.match(await page.locator('#basket').textContent(),/URBAN FIT — DUO M \/ XL — 94.99 €/);
      await page.getByRole('button',{name:'Retirer',exact:true}).click();
      assert.equal(await page.locator('#qty').textContent(),'0');
      await page.locator('#basket').getByRole('button',{name:'Fermer',exact:true}).click();
      assert.deepEqual(issues,[]);
      console.log(engineName, label, 'OK — 39 fiches, 24 images de fiche, géométrie, filtres, agrandissement, avis, export, panier, zéro erreur');
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
