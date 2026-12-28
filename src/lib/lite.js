// Embedded-app user agents are not a reliable signal of device performance.
// Only an explicit preview request or the browser's network/data-saver hints
// should disable features for the lightweight experience.
export function isLiteBrowser({
  search = globalThis.location?.search ?? '',
  connection = globalThis.navigator?.connection,
} = {}) {
  const mode = new URLSearchParams(search).get('lite');
  if (mode === '1') return true;
  if (mode === '0') return false;

  return Boolean(
    connection?.saveData
    || /^(slow-2g|2g)$/.test(connection?.effectiveType || ''),
  );
}

export function initLiteMode() {
  const lite = isLiteBrowser();
  document.documentElement.classList.toggle('lite-mode', lite);
  document.documentElement.dataset.browserMode = lite ? 'lite' : 'full';
  try {
    sessionStorage.setItem('mbtech.browser-mode', lite ? 'lite' : 'full');
  } catch {
    // Session storage can be unavailable in private browsing.
  }
  return lite;
}
