// Runs in <head> before the body is painted (a file, because the CSP forbids inline scripts).
// index.html carries a prerendered landing page; show it only where the app would show it: the front page,
// for a visitor who sees the app in English (chosen, or no choice yet and the browser is not Turkish: the same rule as
// initial() in src/lib/i18n/index.svelte.ts). Everywhere else it is hidden and the app paints as before.
// Without JavaScript (some crawlers) it simply stays visible.
(function () {
  var d = document.documentElement, h = location.hash, home = location.pathname === '/';
  var lang = null;
  try { lang = localStorage.getItem('balonca.locale'); } catch (e) {}
  var en = lang === 'en' || (lang !== 'tr' && !/^tr\b/i.test(navigator.language || ''));
  if (!(home && (h === '' || h === '#' || h === '#/') && en)) d.classList.add('no-prerender');
  // Any other path is served the same index.html by the web server: it is not the front page, so no canonical.
  if (!home) { var c = document.querySelector('link[rel="canonical"]'); if (c) c.parentNode.removeChild(c); }
  // Same rule as applyTheme() in src/lib/theme.svelte.ts, early so the page does not flash light.
  var t = 'auto';
  try { t = localStorage.getItem('balonca.theme') || 'auto'; } catch (e) {}
  var dark = t === 'dark' || (t !== 'light' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  d.setAttribute('data-theme', dark ? 'dark' : 'light');
})();
