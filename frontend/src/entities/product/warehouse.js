let today = '', soonLimit = '';

// Каталог и склад загружаются с Java-сервера.
let products = [], menu = [], lots = [], history = [], events = [], recommendations = [],
  cart = [],
  search = '',
  zone = 'Все зоны',
  stockFilter = 'all',
  expiryFilter = 'attention',
  category = 'Все',
  page = 1,
  expanded = -1;

let receipts = [];
let serverStopList = [];

function applyLedger(data) {
  today = data.today;
  soonLimit = addDays(today, 2);
  products = data.products.map(({ name, unit, zone, icon, minimum }) => [name, unit, zone, icon, minimum]);
  menu = data.drinks.map(({ name, category, volume, recipe }) =>
    [name, category, volume, recipe.map(({ productId, quantity }) => [productId, quantity])]);
  if (cart.length !== menu.length) cart = menu.map(() => 0);
  // В строке партии по порядку идут ID продукта, остаток, срок годности, номер поставки и ID партии.
  lots = data.lots;
  history = data.supplies;
  events = data.events;
  receipts = data.receipts;
  serverStopList = data.stopList;
  recommendations = data.recommendations;
}
