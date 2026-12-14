function recipe(drinkId) {
  const [name, , volume, ingredients] = menu[drinkId];
  const rows = ingredients
    .map(
      ([id, amount]) => `
    <div class="buy-row" style="padding-block:10px">
      <span>${products[id][0]}</span>
      <strong>${stockQty(id, amount)}</strong>
    </div>`
    )
    .join('');
  const action = "$('#modal').close();category='Все';go('orders')";

  modal(
    name,
    `
    <p class="sub">Состав на порцию · ${volume} мл</p>
    ${rows}
    ${btn('В меню кофейни', action, 'primary', 'cup')}`
  );
}

function drinkArt(drinkId) {
  const colors = [
    '#d0a37c',
    '#bd886c',
    '#dda98f',
    '#cfb486',
    '#d7ad82',
    '#b18a75',
    '#b76e54',
    '#d9be98',
    '#c5aa86',
    '#dcc384',
  ];
  const tea = drinkId >= 7;
  const tallCup = [3, 4].includes(drinkId);
  const smallCup = drinkId === 0;
  const top = smallCup ? 17 : tallCup ? 9 : 13;
  const bottom = smallCup ? 31 : 34;
  const left = tallCup ? 17 : 10;
  const right = tallCup ? 38 : 42;
  const height = bottom - top;
  const width = right - left;
  const drinkColor = tea ? '#946f44' : drinkId <= 1 ? '#704731' : '#ad805c';
  const foam =
    drinkId > 1 && !tea
      ? `<path d="M22 ${top}q6-3 11 0-5 3-9 0" stroke="#f1dfb8" stroke-width="1.2"/>`
      : '';
  const teaTag = tea ? '<path d="M34 14v8l3 2-1 4-5-1 1-4 2-1" stroke="#76573b"/>' : '';

  return `
    <svg class="drink-illustr" viewBox="0 0 64 44" fill="none" stroke="#64402d"
      stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <ellipse cx="30" cy="37" rx="23" ry="3" fill="#eadac3" stroke="none"/>
      <path d="M${right} ${top + 2}c13-3 15 13-1 13"/>
      <path d="M${left} ${top}H${right}q0 ${height} -8 ${height}h-${width - 16}q-7 -1 -8 -${height}Z"
        fill="${colors[drinkId]}"/>
      <ellipse cx="${(left + right) / 2}" cy="${top}" rx="${width / 2}" ry="3.3" fill="${drinkColor}"/>
      ${foam}
      ${teaTag}
      <path d="M9 35q21 6 42-1"/>
    </svg>`;
}
