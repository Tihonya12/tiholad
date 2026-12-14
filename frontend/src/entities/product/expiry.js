// В последний день срока годности партия ещё входит в доступный остаток.
const available = (i, stock = lots) =>
  stock.filter((l) => l[0] === i && l[2] >= today).reduce((a, l) => a + l[1], 0);
const state = (l) => (l[2] < today ? 'late' : l[2] <= soonLimit ? 'soon' : 'good');
const live = () => lots.filter((l) => l[1] > 0);
const stateOf = (i) =>
  live().some((l) => l[0] === i && state(l) === 'late')
    ? 'late'
    : live().some((l) => l[0] === i && state(l) === 'soon')
      ? 'soon'
      : 'good';
const stateText = { good: 'В норме', soon: 'До 2 дней', late: 'Просрочено' };
const badge = (s, label = stateText[s]) => '<span class="badge ' + s + '">' + label + '</span>';
const tile = (i) =>
  '<span class="tile" data-t="' + products[i][3] + '">' + icon(products[i][3]) + '</span>';
const stockQty = (i, amount) => num(amount) + ' ' + products[i][1];
