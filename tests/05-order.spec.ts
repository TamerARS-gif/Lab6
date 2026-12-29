import { test, expect } from './fixtures';
import { fillBasket, checkCart, placeOrder, cartLink, openOrder, checkOrder } from './cart';

test('T05. Покупка двух ламп и кабеля с кодом STUDENT10', async ({ shop }) => {
  const { page } = shop;
  await fillBasket(page);
  await checkCart(page, 2, 1, true);
  const id = await placeOrder(page);

  await cartLink(page).click();
  await expect.soft(page.getByText(/корзин[ае].{0,15}пуст|в корзине нет товаров/i)).toBeVisible();
  await expect.soft(page.getByTestId(/^cart-item-p\d+$/)).toHaveCount(0);
  expect.soft((await shop.get('/cart')).items?.length, 'Корзина пуста').toBe(0);

  await openOrder(page, id);
  await checkOrder(page);
});