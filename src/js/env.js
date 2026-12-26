// Environment & Browser capabilities detector (Telegram WebView, Mobile, Share API)

export function isTelegramWebView() {
  const ua = navigator.userAgent || '';
  return (
    /Telegram/i.test(ua) ||
    Boolean(window.TelegramWebviewProxy) ||
    Boolean(window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData)
  );
}

export function canShareFiles() {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof navigator.canShare === 'function';
}

export function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
