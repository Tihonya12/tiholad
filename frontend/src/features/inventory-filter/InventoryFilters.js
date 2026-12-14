function openExpiry(filter) {
  expiryFilter = filter;
  if ($('#modal').open) $('#modal').close();
  go('expiry');
}
function resetStock() {
  search = '';
  zone = 'Все зоны';
  stockFilter = 'all';
  page = 1;
  expanded = -1;
  go('stock');
}

function setStockFilter(k) {
  stockFilter = k;
  page = 1;
  expanded = -1;
  render();
}
function setSearch(s) {
  search = s;
  page = 1;
  expanded = -1;
  inventoryTable();
}
function setZone(s) {
  zone = s;
  page = 1;
  expanded = -1;
  inventoryTable();
}

function setExpiry(k) {
  expiryFilter = k;
  render();
}
