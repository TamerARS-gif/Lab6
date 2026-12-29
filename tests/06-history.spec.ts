import { isDeepStrictEqual } from 'node:util';
import { test, expect, logout, login } from './fixtures';
import { fillBasket, placeOrder, openOrder, checkOrder } from './cart';

test('T06. После входа сохранены получатель, адрес и итог заказа', async ({ shop }) => {
  const { page } = shop;
  // Это новый заказ. Никаких ссылок и файлов из T05.
  await fillBasket(page);
  const id = await placeOrder(page);
  const original = await shop.get('/orders/' + id);
  expect.soft(original.total).toBe(246_000);
  await logout(page);
  const secondSession = await login(page);
  await openOrder(page, id);
  await checkOrder(page);

  const again = await secondSession.get('/orders/' + id);
  expect(isDeepStrictEqual(again, original), 'Содержимое заказа не изменилось').toBe(true);
});
