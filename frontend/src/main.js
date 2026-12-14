$('#close').innerHTML = icon('close');
$('#close').addEventListener('click', () => $('#modal').close());
$('.notify').addEventListener('click', alerts);
$('#modal').addEventListener('click', (e) => {
  if (e.target === $('#modal')) {
    const b = e.target.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      e.target.close();
  }
});

window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});

if (channel) channel.onmessage = initializeLedger;
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && loaded) initializeLedger();
});

initializeLedger();
