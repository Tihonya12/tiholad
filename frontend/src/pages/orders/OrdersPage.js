function setCat(k) {
  category = k;
  render();
}

function missingDetails(missing, forDrink = false) {
  return (
    '<dl class="missing-list">' +
    missing
      .map((m) => {
        const q = (n) => stockQty(m.id, n);
        const allocation = m.allocated
          ? '<span>На выбранные напитки <b>' + q(m.allocated) + '</b></span>'
          : '';
        return (
          '<div><dt>' +
          products[m.id][0] +
          '<strong>Не хватает ' +
          q(m.deficit) +
          '</strong></dt>' +
          '<dd><span>Годный остаток на складе <b>' +
          q(m.onHand) +
          '</b></span>' +
          allocation +
          (m.allocated ? '<span>Свободно для добавления <b>' + q(m.free) + '</b></span>' : '') +
          '<span>' +
          (forDrink ? 'Нужно на одну порцию' : 'Нужно на весь заказ') +
          ' <b>' +
          q(m.required) +
          '</b></span></dd></div>'
        );
      })
      .join('') +
    '</dl>'
  );
}
function showMissing(title, missing, drink) {
  const portion =
    drink === undefined
      ? ''
      : '<p class="sub">' + menu[drink][0] + ' · объём напитка ' + menu[drink][2] + ' мл</p>';
  modal(title, portion + missingDetails(missing, drink !== undefined));
}
function explainDrink(i) {
  const missing = shortages(menu[i][3], cartIngredients());
  if (missing.length) showMissing(drinkWarningTitle(i), missing, i);
}
function drinkWarningTitle(i) {
  return cart[i] ? 'Не хватает ещё на одну порцию' : 'Не хватает на одну порцию';
}
function stepper(i, missing) {
  const blocked = missing.length > 0;
  const label = blocked ? 'Почему нельзя добавить порцию: ' : 'Добавить порцию: ';
  return (
    '<span class="stepper"><button aria-label="Убрать порцию: ' +
    menu[i][0] +
    '" ' +
    (!cart[i] ? 'disabled' : '') +
    ' onclick="addDrink(' +
    i +
    ',-1)">' +
    icon('minus') +
    '</button><strong>' +
    cart[i] +
    '</strong><button aria-label="' +
    label +
    menu[i][0] +
    '" ' +
    (blocked
      ? 'class="blocked-add" aria-haspopup="dialog" title="Посмотреть, чего не хватает" '
      : '') +
    'onclick="addDrink(' +
    i +
    ',1)">' +
    icon('plus') +
    '</button></span>'
  );
}
function drinkWarning(i, missing) {
  if (!missing.length) return '';
  return (
    '<button class="shortage-note" onclick="explainDrink(' +
    i +
    ')" aria-haspopup="dialog">' +
    '<strong>' +
    drinkWarningTitle(i) +
    '</strong><span>' +
    deficitSummary(missing) +
    '</span>' +
    icon('chevron') +
    '</button>'
  );
}
function drinkCard(drinkId, missing) {
  const [name, , volume, ingredients] = menu[drinkId];
  const ingredientNames = ingredients.map(([id]) => products[id][0]).join(' · ');
  return `
    <article class="drink" data-drink="${drinkId}">
      <div class="drink-top">
        ${drinkArt(drinkId)}
        <span class="sub drink-volume">${volume} мл</span>
      </div>
      <h3>${name}</h3>
      <p class="sub">${ingredientNames}</p>
      ${drinkWarning(drinkId, missing)}
      <div class="drink-foot">
        <button class="text-link" onclick="recipe(${drinkId})">Состав</button>
        ${stepper(drinkId, missing)}
      </div>
    </article>`;
}

function orders() {
  // При проверке новой порции учитываем продукты для всех напитков, уже добавленных в корзину.
  const reserved = cartIngredients();
  const extraPortion = menu.map((drink) => shortages(drink[3], reserved));
  const unavailableDrinks = serverStopList.map((id) => ({ id, missing: shortages(menu[id][3]) }));
  const orderShortage = orderNeeds(reserved);
  const categories = ['Все', 'Кофе', 'Какао', 'Чай'].map((name) => [name, name]);
  const cards = menu
    .map(([, group], id) => {
      const show = category === 'Все' || category === group;
      return show ? drinkCard(id, extraPortion[id]) : '';
    })
    .join('');

  const lines = cart
    .map((quantity, id) => {
      if (!quantity) return '';
      return `
      <div class="list-row">
        <strong>${menu[id][0]}</strong>
        <span class="push">${stepper(id, extraPortion[id])}</span>
      </div>`;
    })
    .join('');
  const orderWarning = orderShortage.length
    ? `
    <div class="order-block">
      <strong>Не хватает для заказа</strong>
      ${missingDetails(orderShortage)}
    </div>`
    : '';

  const stopRows = unavailableDrinks
    .map(
      ({ id, missing }) => `
    <li>
      <strong>${menu[id][0]}</strong>
      <span>Не хватает: ${deficitSummary(missing)}</span>
    </li>`
    )
    .join('');
  const count = portions();
  const volume = cart.reduce((total, quantity, id) => total + quantity * menu[id][2], 0);
  const availableText = count
    ? 'Каждый напиток доступен для отдельного заказа.'
    : 'Все напитки доступны';
  const stopList = stopRows
    ? `<ul class="stop-list">${stopRows}</ul>`
    : `<p class="sub">${availableText}</p>`;
  const disableCheckout = !count || orderShortage.length > 0;
  const emptyCart = '<p class="empty">Добавьте напиток кнопкой «+» в меню.</p>';

  return `
    <div class="layout">
      <section class="panel section-pad">
        <div class="panel-head">
          <h2>Меню кофейни</h2>
          <span class="count">${menu.length}</span>
        </div>
        ${pills(categories, category, 'setCat')}
        <div class="menu-grid" style="margin-top:18px">${cards}</div>
      </section>
      <aside class="rail">
        <section class="panel section-pad cart">
          <div class="panel-head">
            <h2>Текущий заказ</h2>
            <span class="count">${count}</span>
          </div>
          ${lines || emptyCart}
          ${count ? `<div class="list-row"><span>Объём заказа</span><strong class="push">${num(volume)} мл</strong></div>` : ''}
          ${orderWarning}
          <button class="btn primary" ${disableCheckout ? 'disabled' : ''} onclick="checkout()">
            Оформить заказ
          </button>
        </section>
        <section class="panel section-pad">
          <div class="aside-head">${icon('cup')}<h2>Стоп-лист</h2></div>
          ${stopList}
        </section>
      </aside>
    </div>`;
}

function addDrink(i, delta) {
  if (saving || loading) return;
  if (delta > 0 && cart[i] >= 999) {
    toast('В одном заказе доступно до 999 порций одного напитка.');
    return;
  }
  if (delta > 0 && shortages(menu[i][3], cartIngredients()).length) {
    explainDrink(i);
    return;
  }
  cart[i] = Math.max(0, cart[i] + delta);
  render();
}

// Оформление заказа и история.
const receiptNumber = (id) => '№ ' + String(id).padStart(3, '0');
const receiptTime = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' });
const receiptDate = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Moscow',
});
function orderHistory() {
  if (!receipts.length)
    return (
      '<section class="panel history-empty"><span class="receipt-mark">' +
      icon('book') +
      '</span><h2>Пока нет оформленных заказов</h2><p class="sub">После оформления здесь появятся время, напитки и количество порций.</p></section>'
    );
  return (
    '<section class="panel receipt-panel"><div class="receipt-row receipt-heading"><span>Заказ</span>' +
    '<span>Оформлен</span><span>Напитки</span><span>Порций</span></div><ol class="receipts">' +
    receipts
      .map((r) => {
        const date = new Date(r.createdAt);
        const total = r.items.reduce((sum, line) => sum + line.quantity, 0);
        return (
          '<li class="receipt-row"><strong class="receipt-id">' +
          receiptNumber(r.id) +
          '</strong><time datetime="' +
          date.toISOString() +
          '"><b>' +
          receiptTime.format(date) +
          '</b> · ' +
          receiptDate.format(date) +
          '</time><ul class="receipt-items">' +
          r.items
            .map(
              (line) =>
                '<li>' +
                esc(line.name) +
                ' <small>' +
                num(line.volume) +
                ' мл</small><span>× ' +
                num(line.quantity) +
                '</span></li>'
            )
            .join('') +
          '</ul><span class="receipt-total" aria-label="Всего порций: ' +
          total +
          '">' +
          total +
          '</span></li>'
        );
      })
      .join('') +
    '</ol></section>'
  );
}
// Отправляем количество порций каждого напитка. Сервер сам рассчитывает расход по рецептам.
function checkout() {
  if (!portions()) return;
  saveChange(
    'orders',
    { quantities: [...cart] },
    (result) => {
      cart = menu.map(() => 0);
      render();
      toast('Заказ ' + receiptNumber(result.id) + ' оформлен');
    }
  );
}
