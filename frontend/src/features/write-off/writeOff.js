// Списание остатков из отдельной партии.
function writeOff(batchId) {
  const lot = lots.find((row) => row[4] === batchId);
  if (!lot || lot[1] <= 0) return;
  const [id, balance, date, batch] = lot;
  const initial = state(lot) === 'late' ? balance : '';
  modal(
    'Списать продукт',
    '<p><strong>' +
      esc(products[id][0]) +
      '</strong> · партия № ' + batchId + ' · поставка ' +
      esc(batch) +
      '</p>' +
      '<p class="sub">Срок годности до ' +
      formatDate(date) +
      ' · остаток <strong id="writeoff-balance">' +
      stockQty(id, balance) +
      '</strong></p>' +
      '<form class="writeoff-form" onsubmit="confirmOff(event,' +
      batchId +
      ')">' +
      '<label><span class="label">Количество для списания, ' +
      products[id][1] +
      '</span>' +
      '<input class="field" name="quantity" type="number" min="1" max="' +
      balance +
      '" step="1" required value="' +
      initial +
      '" aria-describedby="writeoff-error" autofocus></label>' +
      '<button type="button" class="btn outline" onclick="this.form.elements.quantity.value=this.form.elements.quantity.max">Весь остаток</button>' +
      '<p class="writeoff-error" id="writeoff-error" role="alert"></p>' +
      '<button type="submit" class="btn primary">Подтвердить списание</button></form>'
  );
}

function confirmOff(event, batchId) {
  event.preventDefault();
  const form = event.currentTarget;
  const field = form.elements.quantity;
  const quantity = field.valueAsNumber;
  const selected = lots.find((row) => row[4] === batchId);
  if (!selected || !Number.isSafeInteger(quantity) || !form.reportValidity() || saving || loading)
    return;

  const submit = form.querySelector('[type=submit]');
  submit.disabled = true;
  saveChange(
    'writeoffs',
    { batchId, quantity },
    () => {
      if (form.isConnected) $('#modal').close();
      render();
      toast('Списано: ' + products[selected[0]][0] + ' · ' + stockQty(selected[0], quantity));
    },
    (message) => {
      if (!form.isConnected) {
        toast(message);
        return;
      }
      const balance = lots.find((row) => row[4] === batchId)?.[1] ?? 0;
      field.max = balance;
      $('#writeoff-balance').textContent = stockQty(selected[0], balance);
      $('#writeoff-error').textContent = message;
      submit.disabled = balance === 0;
    }
  );
}
