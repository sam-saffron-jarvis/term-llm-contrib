const { webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await webkit.launch({ executablePath: process.env.WEBKIT_PATH, timeout: 12000 });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      colorScheme: 'light',
      serviceWorkers: 'block',
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.setDefaultTimeout(9000);
    await p.goto(process.argv[2] + '?agent-studio=ada', { waitUntil: 'domcontentloaded' });
    const w = p.locator('#termAgentStudioWindow');
    const L = (q) => w.locator(q);
    await L('#desc').waitFor();
    await L('#status .ok').waitFor();
    await p.screenshot({ path: 'tmp/webkit.png' });
    assert(await L('#app').evaluate((e) => e.scrollWidth <= e.clientWidth));
    await L('[data-a=files]:visible').first().tap();
    await L('[data-v="reading-list.md"]').tap();
    await L('.tiptap').filter({ hasText: 'Always link' }).waitFor();
    await L('.expand').tap();
    await L('#query').fill('review');
    await L('.skill[data-v="reviewer"]').tap();
    await L('h1').filter({ hasText: 'reviewer' }).waitFor();
    await L('#hero [data-a=copy]').tap();
    await L('[data-a=ok]').tap();
    await L('#desc').waitFor();
    await L('#desc').fill('Changed from WebKit');
    await L('[data-a=save]').tap();
    await L('.saved').waitFor();
    const close = L('.close-skills');
    await close.tap();
    await w.waitFor({ state: 'hidden' });
    const menu = p.locator('#mobileMenuBtn');
    await menu.tap();
    await p.locator('#termAgentStudioButton').tap();
    await L('#desc').waitFor();
    await close.tap();
    await w.waitFor({ state: 'hidden' });
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    assert.deepEqual(errors, []);
    console.log('PASS WebKit touch layout, drawer, fragment, copy, search, update, back to chat');
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err.message.slice(0, 460));
  process.exitCode = 1;
});
