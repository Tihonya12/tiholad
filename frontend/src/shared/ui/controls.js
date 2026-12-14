const btn = (label, action, cl = 'outline', symbol = '') =>
  '<button class="btn ' +
  cl +
  '" onclick="' +
  action +
  '">' +
  (symbol ? icon(symbol) : '') +
  label +
  '</button>';
function modal(title, body) {
  $('#modal-title').textContent = title;
  $('#modal-body').innerHTML = body;
  if (!$('#modal').open) $('#modal').showModal();
}

let timer;
function toast(msg) {
  $('#toast').textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($('#toast').textContent = ''), 3200);
}

function pills(items, current, onSelect) {
  const buttons = items
    .map(([id, label]) => {
      const selected = id === current;
      return `
      <button class="pill ${selected ? 'active' : ''}"
        aria-pressed="${selected}" onclick="${onSelect}('${id}')">${label}</button>`;
    })
    .join('');
  return `<div class="pills">${buttons}</div>`;
}
