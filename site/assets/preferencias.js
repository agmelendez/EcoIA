'use strict';

(() => {
  const root = document.documentElement;
  const preferences = [
    {id: 'preferencia-contraste', key: 'contraste', value: 'alto'},
    {id: 'preferencia-texto', key: 'texto', value: 'grande'}
  ];
  for (const {id, key, value} of preferences) {
    const button = document.getElementById(id);
    if (!button) continue;
    let enabled = false;
    try { enabled = localStorage.getItem(`ecoia-${key}`) === value; } catch { /* Usar la sesión actual. */ }
    const apply = () => {
      if (enabled) root.dataset[key] = value;
      else delete root.dataset[key];
      button.setAttribute('aria-pressed', String(enabled));
    };
    button.hidden = false;
    apply();
    button.addEventListener('click', () => {
      enabled = !enabled;
      apply();
      try {
        if (enabled) localStorage.setItem(`ecoia-${key}`, value);
        else localStorage.removeItem(`ecoia-${key}`);
      } catch { /* La preferencia funciona mientras la página siga abierta. */ }
    });
  }
  const menu = document.getElementById('preferencias');
  if (menu) menu.hidden = false;
})();
