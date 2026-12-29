import { isDeepStrictEqual } from 'node:util';
import { test, expect } from './fixtures';
import { add, checkCart, checkout, customer, destination } from './cart';
import { lamp } from './prices';

test('T04. Оформление без имени и адреса отклонено', async ({ shop }) => {
  const { page } = shop;
  await add(page, lamp);
  await checkCart(page, 1, 0);
  const cart = await shop.get('/cart');
  const orders = await shop.get('/orders');
  await customer(page).clear();
  await destination(page).clear();

  const requests: string[] = [];
  page.on('request', r => {
    if (r.method() === 'POST' && new URL(r.url()).pathname === '/api/v1/orders')
      requests.push(r.method());
  });
  const invalid = page.locator('input:invalid, textarea:invalid');
  await checkout(page).click();
  if (await invalid.count()) {
    await expect(customer(page)).toHaveJSProperty('required', true);
    await expect(destination(page)).toHaveJSProperty('required', true);
    await expect(customer(page).and(invalid)).toBeVisible();
    await expect(destination(page).and(invalid)).toBeVisible();
    test.info().annotations.push({ type: 'Отказ', description: 'Валидация формы браузером' });
    expect(requests).toHaveLength(0);
  } else {
    await expect(page.getByText(/обязательн|заполните|введите имя|укажите имя/i)).toBeVisible();
    test.info().annotations.push({ type: 'Отказ', description: requests.length ?
      'Запрос отправлен, проверить ответ в трассировке' : 'Проверка на клиенте' });
  }
  await expect(page).toHaveURL(/\/cart$/);
  await checkCart(page, 1, 0);
  expect(isDeepStrictEqual(await shop.get('/orders'), orders), 'Заказы не изменились').toBe(true);
  expect(isDeepStrictEqual(await shop.get('/cart'), cart), 'Корзина не изменилась').toBe(true);
});