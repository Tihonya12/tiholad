// Раздел выбирается по части адреса после #. Например, #stock открывает склад.
function render() {
  if (!loaded) return;
  const v = view();
  const isHistory = location.hash === '#order-history';
  const title = isHistory ? 'История заказов' : views[v][1];
  document.title = title + ' · Тихолад';
  $('nav').innerHTML = Object.entries(views)
    .map(
      ([k, [name, , symbol]]) =>
        '<a class="' +
        (k === v ? 'active' : '') +
        '" ' +
        (k === v ? 'aria-current="page"' : '') +
        ' href="#' +
        k +
        '">' +
        icon(symbol) +
        name +
        '</a>'
    )
    .join('');
  $('.notify').classList.toggle(
    'has',
    live().some((l) => state(l) !== 'good')
  );
  $('.notify').innerHTML = icon('bell');
  let action = '';
  if (v === 'stock') action = btn('Принять поставку', "go('supply')", 'primary', 'plus');
  if (v === 'orders') {
    action = isHistory
      ? '<a class="btn primary" href="#orders">' + icon('cup') + 'К текущему заказу</a>'
      : '<a class="btn outline" href="#order-history">' +
        icon('book') +
        'История заказов <span class="count">' +
        receipts.length +
        '</span></a>';
  }
  const body = isHistory ? orderHistory() : { stock, expiry, supply, orders }[v]();
  const notice = storageNotice ? '<p class="storage-notice" role="status">' + esc(storageNotice) + '</p>' : '';
  $('#app').innerHTML =
    '<div class="headline"><div><div class="date">' +
    icon('cal') +
    headlineDate.format(new Date(today + 'T12:00:00')) + '</div><h1>' +
    title +
    '</h1></div>' +
    action +
    '</div>' +
    notice +
    body;
  if (v === 'stock') inventoryTable();
  if (v === 'supply') updateDates();
}
