export function isLiteBrowser() {
  if (new URLSearchParams(location.search).get('lite') === '1') return true;
  const ua = navigator.userAgent || '';
  return /(FBAN|FBAV|FBIOS|Instagram|Messenger|Musical_ly|TikTok|Bytedance|Line\/|LinkedInApp|Snapchat|Pinterest)/i.test(ua)
    || navigator.connection?.saveData
    || (navigator.connection?.effectiveType && /^(slow-2g|2g)$/.test(navigator.connection.effectiveType));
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
