import { expect, type Page } from '@playwright/test';
import { answer, address, recipient } from './fixtures';
import { bill, lamp, cable, rub } from './prices';

export const cartLink = (page: Page) => page.getByRole('link', { name: /Корзина/ });
export const catalog = (page: Page) => page.getByRole('link', { name: 'Каталог', exact: true });
export const customer = (page: Page) => page.getByRole('textbox', { name: 'Имя получателя' });
export const destination = (page: Page) => page.getByRole('textbox', { name: 'Адрес доставки' });
export const checkout = (page: Page) => page.getByRole('button', { name: 'Оформить заказ' });

export async function add(page: Page, product: typeof lamp) {
  const button = page.getByRole('button', { name: 'В корзину: ' + product.name, exact: true });
  const [response] = await Promise.all([answer(page, 'POST', '/cart/items'), button.click()]);
  expect(response.status()).toBe(200);
  await cartLink(page).click();
  await expect(page.getByTestId('cart-item-' + product.id)).toBeVisible();
}

export async function update(page: Page, product: typeof lamp, count: number) {
  const row = page.getByTestId('cart-item-' + product.id);
  await row.getByRole('spinbutton').fill(String(count));
  const [response] = await Promise.all([
    answer(page, 'PATCH', '/cart/items/' + product.id),
    row.getByRole('button', { name: 'Обновить' }).click(),
  ]);
  expect(response.status()).toBe(200);
}

export async function checkTotals(page: Page, amounts: ReturnType<typeof bill>) {
  for (const [label, value] of [
    ['Товары', amounts.subtotal], ['Скидка', amounts.discount],
    ['Доставка', amounts.delivery], ['Итого', amounts.total],
  ] as const) {
    const field = page.getByText(label, { exact: true }).locator('..');
    const text = rub(value).replaceAll(' ', '\\s*');
    await expect.soft(field, label + ' = ' + rub(value))
      .toHaveText(new RegExp('^\\s*' + label + '\\s*' +
        (label === 'Скидка' ? '[−–-]?\\s*' : '') + text + '\\s*$'));
  }
}

export async function checkCart(page: Page, lamps: number, cables: number, code = false) {
  const expected = bill(lamps, cables, code);
  await expect(page.getByTestId(/^cart-item-p\d+$/)).toHaveCount(expected.items.length);
  for (const item of expected.items) {
    const row = page.getByTestId('cart-item-' + item.id);
    await expect(row).toContainText(item.name);
    await expect.soft(row.getByRole('spinbutton')).toHaveValue(String(item.qty));
    await expect.soft(row).toContainText(rub(item.price) + ' / шт.');
    await expect.soft(row.getByText(rub(item.line), { exact: true })).toBeVisible();
  }
  await checkTotals(page, expected);
}

export async function fillBasket(page: Page) {
  await add(page, lamp);
  await catalog(page).click();
  await add(page, cable);
  await update(page, lamp, 2);
  await catalog(page).click();
  await cartLink(page).click();
  await expect(page.getByTestId('cart-item-p02').getByRole('spinbutton')).toHaveValue('2');
  await page.getByPlaceholder('Введите промокод').fill('STUDENT10');
  const [response] = await Promise.all([
    answer(page, 'POST', '/cart/promo'),
    page.getByRole('button', { name: 'Применить', exact: true }).click(),
  ]);
  expect(response.status()).toBe(200);
}

export async function placeOrder(page: Page): Promise<string> {
  await customer(page).fill(recipient);
  await destination(page).fill(address);
  const [response] = await Promise.all([answer(page, 'POST', '/orders'), checkout(page).click()]);
  expect(response.status()).toBe(201);
  const order = await response.json();
  const id = order.id ?? order.order_id;
  expect(id, 'ID покупки из ответа текущего запуска').toMatch(/^[a-zA-Z0-9_-]+$/);
  await expect(page.getByText(/Заказ успешно оформлен/)).toBeVisible();
  return id;
}

export async function openOrder(page: Page, id: string) {
  await page.getByRole('link', { name: 'Мои заказы' }).click();
  const link = page.locator('a[href="/orders/' + id + '"]');
  await expect(link).toHaveCount(1);
  await link.click();
  await expect(page).toHaveURL(new RegExp('/orders/' + id + '$'));
  await expect(page.getByText('Состав заказа', { exact: true })).toBeVisible();
}

export async function checkOrder(page: Page) {
  const expected = bill(2, 1, true);
  await expect.soft(page.getByText(recipient, { exact: true })).toBeVisible();
  await expect.soft(page.getByText(address, { exact: true })).toBeVisible();
  await expect.soft(page.getByText(/\d+\s*шт\.\s*[×xх]/)).toHaveCount(2);
  for (const item of expected.items) {
    const line = page.getByText(item.name, { exact: true })
      .locator('xpath=ancestor::*[contains(., "шт.")][1]');
    const unit = rub(item.price).replaceAll(' ', '\\s*');
    await expect.soft(line).toContainText(new RegExp('(?:^|\\D)' + item.qty +
      '\\s*шт\\.\\s*[×xх]\\s*' + unit));
    const row = page.getByText(item.name, { exact: true })
      .locator('xpath=ancestor::*[count(.//*[contains(text(),"₽")]) >= 2][1]');
    await expect.soft(row.getByText(rub(item.line), { exact: true })).toBeVisible();
  }
  await checkTotals(page, expected);
}