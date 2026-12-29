import { test, expect, student, logout } from './fixtures';

test('T01. Вход, данные студента и выход', async ({ shop }) => {
  const { page } = shop;
  const { fullName, group } = student();
  for (const value of [fullName, group]) {
    const label = page.getByText(value, { exact: true });
    await expect.poll(() => label.isVisible(), { message: 'Данные видны после входа' }).toBe(true);
  }
  await logout(page);
});
