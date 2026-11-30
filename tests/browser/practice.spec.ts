import { expect, test } from '@playwright/test';

test('a missed key lights up, then practice resumes after an idle pause', async ({
  page,
}, testInfo) => {
  await page.clock.install();
  await page.goto('/');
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
  await page.goto('/');
  await page.getByLabel('Passage length').selectOption('15');
  await page.getByLabel('Word collection').selectOption('outdoors');
  const text = (await page.locator('#accessible-passage').textContent())!;
  await page.keyboard.type(text);
  await expect(page.getByRole('heading', { name: 'Passage complete.' })).toBeVisible();
  await expect(page.locator('#word-progress')).toHaveText('15 / 15 words');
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
}, testInfo) => {
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4173/');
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
