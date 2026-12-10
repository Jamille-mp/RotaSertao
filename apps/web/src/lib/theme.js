const themeKey = 'rotasertao.theme';

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#161c19' : '#f3f4ef');
}

export function initializeTheme() {
  let theme = 'light';
  try {
    if (localStorage.getItem(themeKey) === 'dark') theme = 'dark';
  } catch {
    // The theme can still be changed when browser storage is unavailable.
  }
  applyTheme(theme);
}

export function saveTheme(theme) {
  applyTheme(theme);
  try {
    localStorage.setItem(themeKey, theme);
  } catch {
    // Keep the current document usable without storage.
  }
}
