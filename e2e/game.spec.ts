import { expect, test } from '@playwright/test';

test('menu, how to play, and a tabletop round', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('main-menu')).toBeVisible();
  await expect(page.getByTestId('scoreboard')).toBeHidden();
  await page.getByTestId('how-to-play').click();
  await expect(page.getByTestId('how-panel')).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();

  await page.getByTestId('play-local').click();
  await expect(page.getByTestId('scoreboard')).toBeVisible();
  await expect(page.getByTestId('prompt')).toContainText('flick');

  await page.getByTestId('spin-button').click({ force: true });
  await expect(page.getByTestId('cover-button')).toBeVisible();
  await page.getByTestId('cover-button').click({ force: true });
  await expect(page.getByTestId('call-heads')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId('prompt')).toContainText('call heads or tails');

  await page.getByTestId('call-heads').click({ force: true });
  await expect(page.getByTestId('result-panel')).toBeVisible({ timeout: 12_000 });
  await expect(page.getByTestId('result-panel')).toContainText('takes the round');
  await expect(page.locator('#score-a')).toHaveText(/^[01]$/);
  await expect(page.locator('#score-b')).toHaveText(/^[01]$/);
  const total = Number(await page.locator('#score-a').innerText()) + Number(await page.locator('#score-b').innerText());
  expect(total).toBe(1);
});

test('sound toggle is reachable', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('play-local').click();
  await page.getByTestId('sound-toggle').click();
  await expect(page.getByTestId('sound-toggle')).toHaveText('Sound off');
});
