// Runs in <head> before the body is painted (a file, because the CSP forbids inline scripts).
// index.html carries a prerendered landing page; show it only where the app would show it: the front page,
// for a visitor who has not switched the app to English. Everywhere else it is hidden and the app paints as before.
// Without JavaScript (some crawlers) it simply stays visible.
(function () {
  var d = document.documentElement, h = location.hash, home = location.pathname === '/';
  var en = false;
  try { en = localStorage.getItem('balonca.locale') === 'en'; } catch (e) {}
  if (!(home && (h === '' || h === '#' || h === '#/') && !en)) d.classList.add('no-prerender');
  // Any other path is served the same index.html by the web server: it is not the front page, so no canonical.
  if (!home) { var c = document.querySelector('link[rel="canonical"]'); if (c) c.parentNode.removeChild(c); }
  // Same rule as applyTheme() in src/lib/theme.svelte.ts, early so the page does not flash light.
  var t = 'auto';
  try { t = localStorage.getItem('balonca.theme') || 'auto'; } catch (e) {}
  var dark = t === 'dark' || (t !== 'light' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  d.setAttribute('data-theme', dark ? 'dark' : 'light');
})();
