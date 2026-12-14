// Состав корзины, наличие ингредиентов и стоп-лист.
const portions = () => cart.reduce((total, n) => total + n, 0);
function cartIngredients(quantities = cart) {
  const totals = products.map(() => 0);
  menu.forEach((drink, i) => {
    for (const [ingredient, amount] of drink[3]) totals[ingredient] += amount * quantities[i];
  });
  return totals;
}

function shortages(requirements, reserved = [], stock = lots) {
  const missing = [];
  for (const [id, required] of requirements) {
    const onHand = available(id, stock);
    const allocated = reserved[id] || 0;
    const free = Math.max(0, onHand - allocated);
    if (required > free)
      missing.push({ id, required, onHand, allocated, free, deficit: required - free });
  }
  return missing;
}
function orderNeeds(totals, stock = lots) {
  return shortages(
    totals.map((q, id) => [id, q]),
    [],
    stock
  );
}
function deficitSummary(missing) {
  return missing.map((m) => products[m.id][0] + ' — ' + stockQty(m.id, m.deficit)).join(', ');
}
