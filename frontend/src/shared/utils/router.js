// Навигация и общие функции интерфейса.
const views = {
  stock: ['Склад', 'Остатки на складе', 'box'],
  expiry: ['Сроки', 'Сроки годности', 'clock'],
  supply: ['Поставки', 'Поставки', 'truck'],
  orders: ['Заказы', 'Новый заказ', 'cup'],
};
const view = () =>
  location.hash === '#order-history'
    ? 'orders'
    : Object.hasOwn(views, location.hash.slice(1))
      ? location.hash.slice(1)
      : 'stock';

const go = (s) => {
  if (location.hash === '#' + s) render();
  else location.hash = s;
};
