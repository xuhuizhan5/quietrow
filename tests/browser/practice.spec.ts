import { expect, test } from '@playwright/test';

test('a missed key lights up, then practice resumes after an idle pause', async ({
  page,
}, testInfo) => {
  await page.clock.install();
  await page.goto('./');
  const input = page.getByRole('textbox', { name: 'Type the practice passage' });
  await expect(input).toBeFocused();
  const text = (await page.locator('#accessible-passage').textContent())!;
  const wrong = text[0] === 'z' ? 'q' : 'z';
  await page.keyboard.type(wrong);
  await expect(page.locator('.key.wrong')).toHaveText(wrong.toUpperCase());
  await expect(page.locator('.glyph.error')).toHaveText(text[0]!);
  await page.keyboard.type(text[0]!);
  await expect(page.locator('#accuracy')).toHaveText('50%');
  await expect(page.locator('.glyph.corrected')).toHaveCount(1);
  await page.clock.runFor(6000);
  await expect(page.locator('#typing-hint')).toContainText('Paused');
  await expect(input).toBeFocused();
  await page.keyboard.type(text[1]!);
  await expect(page.locator('.glyph.done')).toHaveCount(2);
  await page.getByRole('link', { name: 'Progress', exact: true }).click();
  await page.getByRole('link', { name: 'Practice', exact: true }).click();
  await expect(page.locator('.glyph.done')).toHaveCount(2);
  await testInfo.attach('Desktop practice', {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  });
});

test('a completed lesson persists, and retry restores that exact passage', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('Passage length').selectOption('15');
  await page.getByLabel('Word collection').selectOption('outdoors');
  const text = (await page.locator('#accessible-passage').textContent())!;
  await page.keyboard.type(text);
  await expect(page.getByRole('heading', { name: 'Passage complete.' })).toBeVisible();
  await expect(page.locator('#passage')).toHaveText(text);
  await expect(page.locator('#guidance')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Next passage' })).toBeFocused();
  await page.getByRole('button', { name: 'Retry passage' }).click();
  await expect(page.locator('#accessible-passage')).toHaveText(text);
  await expect(page.locator('#errors')).toHaveText('0');
  await page.getByRole('link', { name: 'Progress', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('cell', { name: 'Outdoors' })).toBeVisible();
  await expect(page.getByRole('cell', { name: '100%' })).toBeVisible();
});

test('a narrow touch viewport accepts native text input and remembers preferences', async ({
  browser,
  baseURL,
}, testInfo) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto('./');
  const width = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(width[0]).toBe(width[1]);
  await page.evaluate(() => document.fonts.ready);
  await testInfo.attach('Touch layout', {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  });
  await page.getByRole('textbox').tap();
  const text = (await page.locator('#accessible-passage').textContent())!;
  await page.keyboard.insertText(text[0]!);
  await expect(page.locator('.glyph.done')).toHaveCount(1);
  await page.getByRole('button', { name: 'Preferences' }).tap();
  await page.getByRole('switch', { name: /Finger guide/ }).uncheck();
  await page.getByRole('button', { name: 'Close preferences' }).tap();
  await expect(page.locator('#finger-section')).toBeHidden();
  await page.reload();
  await expect(page.locator('#finger-section')).toBeHidden();
  await context.close();
});

test('desktop practice keeps the centered keyboard ratio and reviews the actual corrected passage', async ({
  page,
}, testInfo) => {
  await page.clock.install();
  await page.goto('./');
  for (const viewport of [
    { width: 1280, height: 720 },
    { width: 1920, height: 1080 },
    { width: 2560, height: 1388 },
  ]) {
    await page.setViewportSize(viewport);
    const keys = (await page.locator('#keyboard').boundingBox())!;
    const bench = (await page.locator('.workbench').boundingBox())!;
    expect(Math.abs(keys.x + keys.width / 2 - viewport.width / 2)).toBeLessThan(1);
    expect(keys.width / keys.height).toBeCloseTo(2.82, 2);
    expect(keys.width).toBeLessThan(bench.width * 0.85);
    expect(keys.y + keys.height).toBeLessThanOrEqual(viewport.height);
  }

  const passage = (await page.locator('#accessible-passage').textContent())!;
  const wrong = passage[0] === 'z' ? 'q' : 'z';
  await page.keyboard.type(wrong);
  for (const [index, char] of Array.from(passage).entries()) {
    await page.clock.runFor(120 + (index % 6) * 12);
    await page.keyboard.type(char);
    if (index === Math.floor(passage.length / 2)) {
      await testInfo.attach('Wide desktop practice', {
        body: await page.screenshot(),
        contentType: 'image/png',
      });
    }
  }
  await expect(page.getByRole('heading', { name: 'Passage complete.' })).toBeVisible();
  await expect(page.locator('#word-progress')).toHaveText('1 corrected character');
  await expect(page.locator('.glyph.corrected')).toHaveText(passage[0]!);
  await expect(page.locator('#keyboard')).toBeHidden();
  await expect(page.locator('#finger-section')).toBeHidden();
  await expect(page.locator('#speed-plot')).toBeVisible();
  await expect(page.locator('footer')).toHaveCount(0);
  await testInfo.attach('Wide desktop result', {
    body: await page.screenshot(),
    contentType: 'image/png',
  });

  await page.getByRole('link', { name: 'Progress', exact: true }).click();
  await page.getByRole('link', { name: 'Practice', exact: true }).click();
  await expect(page.locator('#next')).toBeVisible();
  await page.getByRole('button', { name: 'Next passage' }).press('Enter');
  await expect(page.getByRole('textbox')).toBeFocused();
  await expect(page.locator('#word-progress')).toHaveText('0 / 25 words');
  await expect(page.locator('#keyboard')).toBeVisible();
  await expect(page.locator('.glyph.corrected')).toHaveCount(0);
});

test('the demo and its launch link work from a project subdirectory', async ({ page }) => {
  await page.goto('./demo/');
  await expect(page.getByRole('heading', { name: /Quietrow in/ })).toBeVisible();
  const source = await page.locator('video source').evaluate((el) => (el as HTMLSourceElement).src);
  const media = await page.request.get(source, { headers: { Range: 'bytes=0-63' } });
  expect(media.ok()).toBe(true);
  expect(media.headers()['content-type']).toContain('video/mp4');
  expect((await media.body()).subarray(4, 8).toString()).toBe('ftyp');
  await page.getByRole('link', { name: 'Start typing' }).click();
  await expect(page.getByRole('textbox')).toBeFocused();
  for (const asset of await page
    .locator('link[rel=icon], .brand img')
    .evaluateAll((nodes) =>
      nodes.map((el) => (el instanceof HTMLLinkElement ? el.href : (el as HTMLImageElement).src)),
    )) {
    expect(new URL(asset).pathname).toBe('/quietrow/quietrow.svg');
    expect((await page.request.get(asset)).ok()).toBe(true);
  }
});
