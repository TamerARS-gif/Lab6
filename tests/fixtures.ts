import { test as base, expect, type Page } from '@playwright/test';

const api = '/api/v1';
export const recipient = 'Иван Иванов';
export const address = 'Москва, ул. Авиамоторная, д. 8';

export function student() {
  const fullName = process.env.STUDENT_NAME?.trim();
  const group = process.env.STUDENT_GROUP?.trim();
  if (!fullName || !group) throw new Error('Задайте STUDENT_NAME и STUDENT_GROUP');
  return { fullName, group };
}

export function answer(page: Page, method: string, route: string) {
  return page.waitForResponse(r => r.request().method() === method &&
    new URL(r.url()).pathname === api + route);
}

export async function login(page: Page) {
  const { fullName, group } = student();
  const name = page.getByRole('textbox', { name: 'ФИО' });
  await expect(name).toBeVisible();
  await name.fill(fullName);
  await page.getByRole('textbox', { name: 'Группа' }).fill(group);
  const [response] = await Promise.all([
    answer(page, 'POST', '/auth/login'),
    page.getByRole('button', { name: 'Войти в магазин' }).click(),
  ]);
  expect(response.status(), 'Вход через форму').toBe(200);
  const data = await response.json();
  const token = data.token ?? data.access_token ?? data.accessToken;
  if (typeof token !== 'string' || !token) throw new Error('При входе не получен токен');
  await expect(page.getByRole('heading', { name: 'Каталог', exact: true })).toBeVisible();
  return new Store(page, token);
}

export async function logout(page: Page) {
  await page.getByText('Выйти', { exact: true }).click();
  for (const name of ['ФИО', 'Группа'])
    await expect(page.getByRole('textbox', { name })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Войти в магазин' })).toBeVisible();
}

class Store {
  constructor(readonly page: Page, private readonly token: string) {}
  private get headers() { return { Authorization: 'Bearer ' + this.token }; }

  async get(route: string) {
    const response = await this.page.request.get(api + route, { headers: this.headers });
    expect(response.status(), 'Чтение данных магазина').toBe(200);
    return response.json();
  }

  async prepare() {
    const orders = await this.get('/orders');
    const cart = await this.get('/cart');
    if (!Array.isArray(orders) || !Array.isArray(cart.items))
      throw new Error('Неожиданный формат данных. Сброс отменён.');
    if ((orders.length || cart.items.length || cart.promo_code) && process.env.LAB_RESET !== '1')
      throw new Error('Сохраните предыдущие результаты и разрешите сброс через LAB_RESET.');
    const reset = await this.page.request.post(api + '/workspace/reset', {
      headers: this.headers, data: { confirm: true },
    });
    expect(reset.status(), 'Сброс своего пространства').toBe(204);
    await this.page.reload({ waitUntil: 'domcontentloaded' });
    await expect(this.page.getByRole('heading', { name: 'Каталог', exact: true })).toBeVisible();
    expect((await this.get('/cart')).items?.length, 'Корзина пуста').toBe(0);
    expect((await this.get('/orders')).length, 'История пуста').toBe(0);
  }
}

export const test = base.extend<{ shop: Store }>({
  shop: async ({ page }, use, info) => {
    await base.step('Открыть учебный магазин', async () => {
      const home = await page.goto('/', { waitUntil: 'domcontentloaded' });
      expect(home?.ok(), 'Получен документ магазина').toBe(true);
    });
    const shop = await base.step('Войти через форму', () => login(page));
    if (/^T0[3-6]\./.test(info.title))
      await base.step('Подготовить чистую корзину и историю', () => shop.prepare());
    await use(shop);
  },
});
export { expect };
