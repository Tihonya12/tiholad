// Форма новой поставки и история поставок.
let supplyNo = 'П-103',
  supplyDate = today,
  supplyLines = [{ id: 0, q: 1000, days: 7 }];

function nextSupplyNo() {
  const used = new Set(history.map(([number]) => number));
  let number = 103;
  while (used.has('П-' + number)) number++;
  return 'П-' + number;
}

function changeProduct(i, k) {
  supplyLines[i].id = Number(k);
  $('#unit-' + i).textContent = products[k][1];
}
function addLine() {
  if (supplyLines.length >= 50) return;
  supplyLines.push({ id: 1, q: 100, days: 30 });
  render();
}
function removeLine(i) {
  if (supplyLines.length > 1) supplyLines.splice(i, 1);
  render();
}
function updateDates() {
  supplyLines.forEach((l, i) => {
    $('#until-' + i).textContent =
      supplyDate && l.days > 0 && l.days <= 3650
        ? 'Годно до ' + formatDate(addDays(supplyDate, l.days), true)
        : '';
  });
}

// Приём поставки и регистрация партий.
function acceptSupply(e) {
  e.preventDefault();
  saveChange(
    'deliveries',
    {
      number: supplyNo.trim(),
      date: supplyDate,
      lines: supplyLines.map(({ id, q, days }) => ({ id, q: Number(q), days: Number(days) })),
    },
    () => {
      supplyNo = nextSupplyNo();
      supplyDate = today;
      supplyLines = [{ id: 0, q: 1000, days: 7 }];
      render();
      toast('Поставка принята. Остатки обновлены.');
    }
  );
}
