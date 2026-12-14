function stock() {
  const zones = ['Все зоны', 'Бар', 'Холодильник', 'Сухой склад'];
  const zoneOptions = zones
    .map((name) => `<option ${name === zone ? 'selected' : ''}>${name}</option>`)
    .join('');
  const filters = [
    ['all', 'Все партии'],
    ['soon', 'До 2 дней'],
    ['late', 'Просрочено'],
  ];

  return `
    ${metrics()}
    <div class="layout inventory-layout">
      <section class="panel">
        <div class="panel-pad">
          <div class="panel-head">
            <h2>Продукты и партии</h2>
            <span class="count">${products.length}</span>
          </div>
          <div class="tools">
            <label class="search">
              ${icon('search')}
              <input id="query" type="search" class="field" placeholder="Найти продукт"
                aria-label="Найти продукт" value="${esc(search)}" oninput="setSearch(this.value)">
            </label>
            <label class="sel">
              ${icon('filter')}
              <select class="field" aria-label="Зона хранения" onchange="setZone(this.value)">
                ${zoneOptions}
              </select>
              ${icon('down', 'arrow')}
            </label>
          </div>
          ${pills(filters, stockFilter, 'setStockFilter')}
        </div>
        <div id="table"></div>
      </section>
      <aside class="rail">
        ${recommendation()}
        ${purchasePanel()}
        <button class="panel journal" onclick="journal()">
          <span>${icon('book')}Журнал движений</span>
          ${icon('chevron', 'rowchev')}
        </button>
      </aside>
    </div>`;
}

function inventoryTable() {
  const query = search.trim().toLocaleLowerCase('ru').replace(/ё/g, 'е');
  const productIds = products
    .map((_, id) => id)
    .filter((id) => {
      const [name, , storageZone] = products[id];
      const matchesName = name.toLocaleLowerCase('ru').replace(/ё/g, 'е').includes(query);
      const matchesZone = zone === 'Все зоны' || storageZone === zone;
      const matchesStatus =
        stockFilter === 'all' || live().some((lot) => lot[0] === id && state(lot) === stockFilter);
      return matchesName && matchesZone && matchesStatus;
    });

  const pageSize = 6;
  const lastPage = Math.max(1, Math.ceil(productIds.length / pageSize));
  page = Math.min(lastPage, Math.max(1, page));
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, productIds.length);
  const rows = productIds
    .slice(start, end)
    .map((id) => {
      const [name, , storageZone] = products[id];
      const status = stateOf(id);
      const statusText = status === 'late' ? 'Есть просрочка' : stateText[status];
      const isExpanded = expanded === id;
      const batches = isExpanded
        ? `<tr class="more-row"><td colspan="5">${stockBatches(id)}</td></tr>`
        : '';
      return `
      <tr class="item" onclick="toggleProduct(${id})">
        <td>
          <div class="pname">
            <button class="product-btn" aria-expanded="${isExpanded}">${tile(id)}${name}</button>
          </div>
        </td>
        <td class="zone zone-cell">${storageZone}</td>
        <td class="right qty">${stockQty(id, available(id))}</td>
        <td class="st-col">${badge(status, statusText)}</td>
        <td class="chev-cell">${icon(isExpanded ? 'down' : 'chevron', 'rowchev')}</td>
      </tr>
      ${batches}`;
    })
    .join('');
  const emptyRow = '<tr><td class="empty-row" colspan="5">По этим условиям продуктов нет</td></tr>';
  const pageLabel = productIds.length
    ? `${start + 1}–${end} из ${productIds.length}`
    : '0 продуктов';

  $('#table').innerHTML = `
    <div class="table-wrap">
      <table class="inv">
        <thead>
          <tr>
            <th>Продукт</th>
            <th class="zone-cell">Зона хранения</th>
            <th class="right">Доступно</th>
            <th class="st-col">Срок партии</th>
            <th class="chev-cell"></th>
          </tr>
        </thead>
        <tbody>${rows || emptyRow}</tbody>
      </table>
    </div>
    <div class="pagination">
      <span>${pageLabel}</span>
      <div class="pager">
        <button aria-label="Предыдущая страница" ${page === 1 ? 'disabled' : ''} onclick="turnPage(-1)">
          ${icon('back')}
        </button>
        <button aria-label="Следующая страница" ${page === lastPage ? 'disabled' : ''} onclick="turnPage(1)">
          ${icon('chevron')}
        </button>
      </div>
    </div>`;
}

function turnPage(d) {
  page += d;
  expanded = -1;
  inventoryTable();
}
function toggleProduct(i) {
  expanded = expanded === i ? -1 : i;
  inventoryTable();
}
function stockBatches(i) {
  const batches = live()
    .filter((lot) => lot[0] === i)
    .sort((a, b) => a[2].localeCompare(b[2]));
  return (
    batches
      .map(
        (lot) =>
          '<div class="batch-line"><div><strong>Партия № ' + lot[4] +
          '</strong><span>Поставка ' + esc(lot[3]) + ' · годна до ' +
          formatDate(lot[2]) +
          '</span></div><strong class="qty">' +
          stockQty(i, lot[1]) +
          '</strong>' +
          btn('Списать', 'writeOff(' + lot[4] + ')', 'outline', 'trash') +
          '</div>'
      )
      .join('') || '<p class="batch-line">В партиях нет остатков для списания.</p>'
  );
}
