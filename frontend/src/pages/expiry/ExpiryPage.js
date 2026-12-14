// Контроль сроков годности.

function expiry() {
  const filters = [
    ['attention', 'Требуют внимания'],
    ['late', 'Просрочено'],
    ['soon', 'До 2 дней'],
    ['all', 'Все сроки'],
  ];
  const batches = live()
    .filter((lot) => {
      const status = state(lot);
      if (expiryFilter === 'all') return true;
      if (expiryFilter === 'attention') return status !== 'good';
      return status === expiryFilter;
    })
    .sort((a, b) => a[2].localeCompare(b[2]));

  const rows = batches
    .map((lot) => {
      const [productId, amount, expires, number, batchId] = lot;
      const status = state(lot);
      const daysLeft = Math.round((Date.parse(expires) - Date.parse(today)) / 86400000);
      const label = daysLeft < 0
        ? 'Просрочено'
        : daysLeft === 0
          ? 'Истекает сегодня'
          : daysLeft === 1
            ? 'Истекает завтра'
            : `Осталось ${daysLeft} дн.`;
      return `
      <div class="list-row">
        ${tile(productId)}
        <div>
          <strong>${products[productId][0]}</strong>
          <span class="sub">Партия № ${batchId} · ${esc(number)} · до ${formatDate(expires, true)}</span>
        </div>
        ${badge(status, label)}
        <strong class="qty">${stockQty(productId, amount)}</strong>
        ${btn('Списать', `writeOff(${batchId})`)}
      </div>`;
    })
    .join('');

  return `
    ${metrics()}
    <section class="panel section-pad">
      <div class="panel-head">
        <h2>Контроль партий</h2>
        <span class="count">${batches.length}</span>
      </div>
      ${pills(filters, expiryFilter, 'setExpiry')}
      <div style="margin-top:17px">${rows || '<p class="empty">Партий с таким сроком нет.</p>'}</div>
    </section>`;
}
