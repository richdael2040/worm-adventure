if ('serviceWorker' in navigator) {
  const updating = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (updating && window.wormApp?.state?.mode === 'lobby') window.location.reload();
  });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
