import { expect, test } from '@playwright/test';
import { bill, rub } from './prices';

const examples = [
  // Лампы, кабели, промокод, товары, скидка, доставка, к оплате (копейки)
  [0, 0, false,      0,     0,     0,      0],
  [1, 0, false, 100000,     0, 30000, 130000],
  [1, 1, false, 140000,     0, 30000, 170000],
  [1, 2, false, 180000,     0, 30000, 210000],
  [2, 1, false, 240000,     0, 30000, 270000],
  [2, 1, true,  240000, 24000, 30000, 246000],
  [2, 0, true,  200000, 20000, 30000, 210000],
  [3, 0, false, 300000,     0,     0, 300000],
  [3, 0, true,  300000, 30000, 30000, 300000],
] as const;

test('Расчёт корзины по девяти примерам из ЛР5', async () => {
  for (const [a, b, promo, ...expected] of examples) {
    await test.step('Лампы ' + a + ', кабели ' + b + (promo ? ', с кодом' : ', без кода'), () => {
      const x = bill(a, b, promo);
      expect([x.subtotal, x.discount, x.delivery, x.total]).toEqual(expected);
      expect(x.items.reduce((sum, item) => sum + item.line, 0)).toBe(x.subtotal);
    });
  }

  await test.step('Итог для одной лампы и двух кабелей', () => {
    expect(rub(bill(1, 2).total)).toBe('2 000,00 ₽');
  });
});
