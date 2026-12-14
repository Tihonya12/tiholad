// Сервер хранит склад и проверяет каждую операцию перед записью.

let saving = false;
let loaded = false;
let loading = false;
let storageNotice = '';
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('tiholad-server') : null;

async function request(path, options) {
  const response = await fetch('/api/' + path, { ...options, signal: AbortSignal.timeout(6000) });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.message || 'Ошибка сервера.'), { result });
  return result;
}

async function saveChange(path, values, onSuccess, onFailure = toast) {
  if (saving || loading) return;
  saving = true;
  try {
    const options = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...values, requestId: crypto.randomUUID() }),
    };
    let result;
    try {
      result = await request(path, options);
    } catch (error) {
      if (error.result) throw error;
      // При потере ответа повторяем ту же операцию с тем же идентификатором.
      result = await request(path, options);
    }
    applyLedger(result.state);
    storageNotice = '';
    onSuccess(result);
    channel?.postMessage('updated');
  } catch (error) {
    try {
      applyLedger(await request('state'));
      storageNotice = '';
    } catch {
      storageNotice = 'Нет связи с Java-сервером. Показаны последние полученные данные.';
    }
    render();
    if (error.result?.missing?.length) showMissing('Не хватает для заказа', error.result.missing);
    else onFailure(error.result?.message || 'Ответ не получен. Перед повтором проверьте историю или журнал.');
  } finally {
    saving = false;
  }
}

async function initializeLedger() {
  if (loading || saving) return;
  if (location.protocol === 'file:') {
    $('#app').innerHTML = '<section class="panel section-pad"><h1>Тихолад</h1><p>Откройте PowerShell в папке <code>backend</code> и выполните команды по очереди.</p><p><code>.\\mvnw.cmd clean package</code></p><p><code>java --enable-native-access=ALL-UNNAMED -jar target/tiholad.jar --open</code></p></section>';
    return;
  }
  loading = true;
  if (!loaded) $('#app').innerHTML = '<p class="sub" role="status">Загружаем склад…</p>';
  try {
    applyLedger(await request('state'));
    if (!loaded) {
      supplyNo = nextSupplyNo();
      supplyDate = today;
      loaded = true;
    }
    storageNotice = '';
    render();
  } catch {
    if (loaded) {
      storageNotice = 'Нет связи с Java-сервером. Показаны последние полученные данные.';
      render();
    } else {
      $('#app').innerHTML = '<section class="panel section-pad"><h1>Склад недоступен</h1><p>Проверьте, что Java-сервер запущен.</p><button class="btn primary" onclick="initializeLedger()">Повторить</button></section>';
    }
  } finally {
    loading = false;
  }
}
