// Runs before the first paint. Shares the light or dark choice with the GT Meal Plan System portal.
(function () {
  var root = document.documentElement, saved = null;
  try { saved = localStorage.getItem('gt-theme'); } catch (e) { /* storage is off */ }
  if (saved === 'dark' || saved === 'light') root.setAttribute('data-theme', saved);
  window.FPTheme = {
    dark: function () { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; },
    toggle: function () {
      var next = this.dark() ? 'light' : 'dark';
      if (window.GTTheme) window.GTTheme.set(next);
      else { root.setAttribute('data-theme', next); try { localStorage.setItem('gt-theme', next); } catch (e) { /* storage is off */ } }
      return next;
    }
  };
})();
