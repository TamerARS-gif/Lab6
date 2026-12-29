import { test, expect } from './fixtures';

test('T02. Поиск «лампа» и восстановление всего каталога', async ({ shop }) => {
  const { page } = shop;
  const products: Array<{ id: string; name: string }> = await shop.get('/products');
  const ids = products.map(p => p.id).sort();
  const matches = products.filter(p => p.name.toLowerCase().includes('лампа'))
    .map(p => p.id).sort();
  expect(matches).toContain('p02');
  expect(ids.length).toBeGreaterThan(matches.length);

  const cards = page.locator('a[href^="/products/"]').filter({ hasText: /\S/ });
  async function check(expected: string[]) {
    await expect(cards).toHaveCount(expected.length);
    await expect.poll(() => cards.evaluateAll(links => links.map(
      link => new URL((link as HTMLAnchorElement).href).pathname.split('/').pop(),
    ).sort())).toEqual(expected);
  }
  const input = page.getByPlaceholder('Найти товар');
  const submit = page.getByRole('button', { name: 'Найти', exact: true });
  await check(ids);
  await input.fill('лампа');
  await submit.click();
  await check(matches);
  await input.clear();
  await submit.click();
  await expect(input).toHaveValue('');
  await check(ids);
});