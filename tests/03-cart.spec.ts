import { test, expect, login, logout } from './fixtures';
import { add, update, catalog, cartLink, checkCart } from './cart';
import { lamp, cable } from './prices';
import type { Page } from '@playwright/test';

async function snapshot(page: Page, stage: string) {
  const rows = page.getByTestId(/^cart-item-p\d+$/);
  await expect(rows.first()).toBeVisible();
  const items = await rows.evaluateAll(nodes => nodes.map(node => {
    const id = node.getAttribute('data-testid')!.slice('cart-item-'.length);
    const qty = node.querySelector<HTMLInputElement>('input[type=number]')?.valueAsNumber;
    return { id, qty };
  }).sort((a, b) => a.id.localeCompare(b.id)));
  console.log(stage + ' — ' + items.map(x => x.id + ' × ' + x.qty).join(', '));
  await checkCart(page, 1, 2);
  return items;
}

test('T03. Сохранение корзины после повторного входа', async ({ shop }) => {
  const { page } = shop;
  await test.step('Сессия 1. Добавить лампу и два кабеля', async () => {
    await add(page, lamp);
    await checkCart(page, 1, 0);
    await catalog(page).click();
    await add(page, cable);
    await checkCart(page, 1, 1);
    await update(page, cable, 2);
  });

  const before = await test.step('Состав корзины до выхода', () => snapshot(page, 'До выхода'));
  await test.step('Завершить сессию 1 и дождаться формы входа', () => logout(page));
  await test.step('Начать сессию 2 без сброса корзины', async () => {
    await login(page);
    await cartLink(page).click();
  });
  const after = await test.step('Состав корзины после входа', () => snapshot(page, 'После входа'));
  expect(after, 'Состав и количества в двух сессиях совпадают').toEqual(before);
});
