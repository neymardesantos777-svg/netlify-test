/* Sets the colour theme before first paint (prevents a light/dark flash). */
(function () {
  var t = null;
  try { t = localStorage.getItem('cc-theme'); } catch (e) {}
  if (t !== 'dark' && t !== 'light') {
    t = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-theme', t);
})();
