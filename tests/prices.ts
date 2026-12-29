// Все расчёты в копейках. Цены p02 и p09 зафиксированы в ЛР4.
export const lamp = { id: 'p02', name: 'Настольная лампа', price: 100_000 };
export const cable = { id: 'p09', name: 'Кабель', price: 40_000 };

export function bill(lamps: number, cables: number, withCode = false) {
  const items = [ { ...lamp, qty: lamps }, { ...cable, qty: cables } ]
    .filter(x => x.qty > 0).map(x => ({ ...x, line: x.qty * x.price }));
  const subtotal = items.reduce((sum, item) => sum + item.line, 0);
  const discount = withCode && subtotal >= 200_000 ? Math.floor((subtotal + 5) / 10) : 0;
  const delivery = items.length && subtotal - discount < 300_000 ? 30_000 : 0;
  return { items, subtotal, discount, delivery, total: subtotal - discount + delivery };
}

export function rub(value: number) {
  return (value / 100).toLocaleString('ru-RU', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).replace(/[\u00a0\u202f]/g, ' ') + ' ₽';
}