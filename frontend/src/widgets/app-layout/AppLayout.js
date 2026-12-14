// Экран склада и карточки сводки.
function metric(value, title, description, tone, drawing, action) {
  return `
    <button class="metric ${tone}" onclick="${action}">
      <span class="metric-number">${value}</span>
      <span class="metric-text">
        <strong>${title}</strong>
        <small>${description}</small>
      </span>
      ${art(drawing)}
    </button>`;
}

function metrics() {
  const expiring = live().filter((lot) => state(lot) === 'soon');
  const expired = live().filter((lot) => state(lot) === 'late');

  function describeBatches(batches) {
    if (!batches.length) return 'Нет таких партий';
    if (batches.length > 1) return 'Открыть партии';
    const [productId, amount] = batches[0];
    return `${products[productId][0]} · ${stockQty(productId, amount)}`;
  }

  return `
    <div class="metrics">
      ${metric(products.length, 'Продуктов на складе', 'В трёх зонах хранения', 'biscuit', 'boxes', 'resetStock()')}
      ${metric(expiring.length, 'Срок на исходе', describeBatches(expiring), 'gold', 'sand', "openExpiry('soon')")}
      ${metric(expired.length, 'Срок истёк', describeBatches(expired), 'rose', 'calendar', "openExpiry('late')")}
    </div>`;
}

function alerts() {
  const batches = live()
    .filter((lot) => state(lot) !== 'good')
    .sort((a, b) => a[2].localeCompare(b[2]));
  const rows = batches
    .map((lot) => {
      const [productId, amount, expires] = lot;
      return `
      <div class="list-row">
        ${tile(productId)}
        <div>
          <strong>${products[productId][0]}</strong>
          <span class="sub">${formatDate(expires)} · ${stockQty(productId, amount)}</span>
        </div>
        ${badge(state(lot))}
      </div>`;
    })
    .join('');
  const body = rows
    ? rows + btn('Открыть сроки', "openExpiry('attention')", 'primary')
    : '<p>Все партии в норме.</p>';
  modal('Требуют внимания', body);
}

function journal() {
  const movements = events
    .map(({ description, createdAt }) => `
    <div class="list-row">
      ${icon('book')}
      <div>
        ${esc(description)}
        <span class="sub">${receiptDate.format(new Date(createdAt))} · ${receiptTime.format(new Date(createdAt))}</span>
      </div>
    </div>`)
    .join('');
  modal('Журнал движений', movements || '<p class="empty">Операций пока нет.</p>');
}

function recommendation() {
  const best = recommendations[0];
  if (!best) {
    return `<section class="panel section-pad">
      <div class="panel-head"><h2>Предложить сегодня</h2></div>
      <p class="sub">Сейчас нет доступных напитков с ингредиентами, срок которых истекает в ближайшие два дня.</p>
    </section>`;
  }
  const [name, , volume] = menu[best.drinkId];
  const more = recommendations.length - 1;
  return `
    <article class="feature">
      <div class="feature-img">
        <img src="src/shared/assets/dishes/featured-drink.jpg" alt="">
        <span class="feature-tag">${icon('spark')}Предложить сегодня</span>
      </div>
      <div class="feature-copy">
        <div class="feature-title">
          <h2>${esc(name)}</h2>
          <small>${volume} мл</small>
        </div>
        <p>${offerReason(best)}</p>
        <div class="feature-actions">
          <button class="light-link" onclick="recipe(${best.drinkId})">Состав на порцию ${icon('arrow')}</button>
          ${more ? `<button class="light-link more" onclick="moreDrinks()">Ещё в подборке (${more})</button>` : ''}
        </div>
      </div>
    </article>`;
}

function offerReason({ productId, quantity, expires }) {
  return `${esc(products[productId][0])} · ${stockQty(productId, quantity)} из партии со сроком до ${formatDate(expires)}.`;
}

function moreDrinks() {
  const suggestions = recommendations
    .slice(1)
    .map((offer) => {
      const [name, , volume] = menu[offer.drinkId];
      return `
      <div class="list-row">
        ${drinkArt(offer.drinkId)}
        <div>
          <strong>${esc(name)}</strong>
          <span class="sub">${volume} мл · ${offerReason(offer)}</span>
        </div>
        <button class="text-link" onclick="recipe(${offer.drinkId})">Состав ${icon('arrow')}</button>
      </div>`;
    })
    .join('');
  modal('Предложить сегодня', suggestions);
}

function purchasePanel() {
  const rows = products
    .map(([name, , , , minimum], id) => {
      const balance = available(id);
      if (balance >= minimum) return '';
      const amount = stockQty(id, minimum - balance);
      return (
        '<li class="purchase-row"><div><strong>' +
        name +
        '</strong><span class="sub">Годный остаток ' +
        stockQty(id, balance) +
        ' · минимум ' +
        stockQty(id, minimum) +
        '</span></div>' +
        '<strong class="qty" aria-label="Докупить ' +
        amount +
        '">' +
        amount +
        '</strong></li>'
      );
    })
    .join('');
  return (
    '<section class="panel aside-card purchases" aria-labelledby="purchases-title"><div class="aside-head">' +
    icon('shop') +
    '<h2 id="purchases-title">Что докупить</h2></div>' +
    (rows
      ? '<ul class="purchase-list">' + rows + '</ul>'
      : '<p class="sub">Годных остатков достаточно по всем продуктам.</p>') +
    '</section>'
  );
}
