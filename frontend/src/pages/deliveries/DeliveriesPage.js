function supply() {
  const lines = supplyLines
    .map((line, index) => {
      const options = products
        .map(
          ([name], id) =>
            `<option value="${id}" ${line.id === id ? 'selected' : ''}>${name}</option>`
        )
        .join('');
      return `
      <div class="supply-line">
        <label>
          <span class="label">Продукт</span>
          <select class="field" onchange="changeProduct(${index},this.value)">${options}</select>
        </label>
        <label>
          <span class="label">Кол-во, <span id="unit-${index}">${products[line.id][1]}</span></span>
          <input required class="field" type="number" min="1" max="9999999" step="1"
            value="${esc(line.q)}" oninput="supplyLines[${index}].q=this.value">
        </label>
        <label>
          <span class="label">Срок, дней</span>
          <input required type="number" min="1" max="3650" step="1" class="field"
            value="${esc(line.days)}" oninput="supplyLines[${index}].days=this.value;updateDates()">
        </label>
        <button type="button" class="ghost" aria-label="Убрать позицию"
          ${supplyLines.length === 1 ? 'disabled' : ''} onclick="removeLine(${index})">
          ${icon('trash')}
        </button>
        <p class="line-date" id="until-${index}"></p>
      </div>`;
    })
    .join('');

  const pastSupplies = history
    .map(([number, date, count, items = []]) => {
      const details = items
        .map(({ batchId, id, q, expires }) =>
          `<p class="sub">№ ${batchId} · ${esc(products[id][0])} · ${stockQty(id, q)} · до ${formatDate(expires, true)}</p>`)
        .join('');
      return `
      <details class="history-row">
        <summary><strong>${esc(number)}</strong> <span class="sub">· ${formatDate(date)}</span></summary>
        <p class="sub">Позиций в поставке: ${count}</p>
        ${details}
      </details>`;
    })
    .join('');

  return `
    <div class="layout">
      <section class="panel section-pad">
        <div class="panel-head"><h2>Новая поставка</h2></div>
        <form onsubmit="acceptSupply(event)">
          <div class="form-grid">
            <label>
              <span class="label">Номер поставки</span>
              <input class="field" required maxlength="30" value="${esc(supplyNo)}"
                oninput="supplyNo=this.value">
            </label>
            <label>
              <span class="label">Дата поступления</span>
              <input type="date" class="field" required min="2020-01-01" max="${today}"
                value="${esc(supplyDate)}" onchange="supplyDate=this.value;updateDates()">
            </label>
          </div>
          <div class="form-subhead"><h3>Состав поставки</h3></div>
          <div id="supply-lines">${lines}</div>
          <div class="form-footer">
            <button type="button" class="text-link" ${supplyLines.length >= 50 ? 'disabled' : ''} onclick="addLine()">${icon('plus')}Ещё позиция</button>
            <button type="submit" class="btn primary">Принять поставку</button>
          </div>
        </form>
      </section>
      <aside class="panel section-pad">
        <div class="panel-head"><h2>История поставок</h2></div>
        ${pastSupplies}
      </aside>
    </div>`;
}
