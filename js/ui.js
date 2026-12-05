const iconPaths = {
  weight: '<path d="M5 9h14l2 11H3L5 9Z"/><circle cx="12" cy="6" r="3"/>',
  hook: '<path d="M12 8v9a4 4 0 0 1-8 0v-2l2 2"/><circle cx="12" cy="5" r="3"/>',
  blade: '<path d="M4 20C3 12 10 6 20 4c-2 10-8 17-16 16Z"/><circle cx="7.5" cy="16.5" r="1"/>',
  ruler: '<g transform="rotate(45 12 12)"><rect x="2" y="8" width="20" height="8" rx="1.5"/><path d="M7 8v4m5-4v3m5-3v4"/></g>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z M3 12l9 5 9-5M3 16l9 5 9-5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  zoom: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4M8 10.5h5m-2.5-2.5v5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  cart: '<use href="#icon-cart"/>',
  bag: '<path d="M5 7h14l1 14H4L5 7Z"/><path d="M9 9V6a3 3 0 1 1 6 0v3"/>',
  whatsapp: '<path d="M12 22a10 10 0 1 0-8.7-5L2 22l5-1.3A10 10 0 0 0 12 22Z"/><path d="M9 7c-1.3-.4-2 1.2-1.8 2.4.3 2.7 4.4 6.7 7.4 7 1.1.2 2.4-.6 2.3-1.6l-2.5-1.5c-.3-.2-.6 0-.9.5-.2.3-.5.4-.8.3-1.3-.5-2.5-1.5-3.1-2.8-.2-.4-.1-.7.2-.9.4-.3.6-.6.4-.9L9 7Z"/>',
};

export function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${iconPaths[name]}</svg>`;
}

const escapedCharacters = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
};

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => escapedCharacters[character]);
}

export function imageMarkup(image, options = {}) {
  const { lazy = false, className = '' } = options;
  return `<img${className ? ` class="${className}"` : ''} src="${escapeHtml(image.src)}" alt="${escapeHtml(image.alt)}" width="${image.width}" height="${image.height}"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
}

export function dialogHeader({ id, title, kicker, closeLabel }) {
  return `<header class="dialog-header"><div><p class="dialog-kicker">${escapeHtml(kicker)}</p><h2 id="${id}">${escapeHtml(title)}</h2></div><button type="button" class="icon-button dialog-close" data-close-dialog aria-label="${escapeHtml(closeLabel)}">${icon('close')}</button></header>`;
}

export function mountDialog(dialog, fallbackFocus) {
  let opener;

  dialog.addEventListener('click', event => {
    if (event.target.closest('[data-close-dialog]')) {
      dialog.close();
      return;
    }
    if (event.target !== dialog) return;

    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });

  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    const target = opener?.isConnected && !opener.hidden ? opener : fallbackFocus;
    target?.focus({ preventScroll: true });
  });

  return trigger => {
    if (dialog.open) return;
    opener = trigger;
    dialog.showModal();
    dialog.querySelector('[data-close-dialog]')?.focus({ preventScroll: true });
  };
}

export function unitsLabel(quantity) {
  return `${new Intl.NumberFormat('pt-BR').format(quantity)} ${quantity === 1 ? 'isca' : 'iscas'}`;
}
