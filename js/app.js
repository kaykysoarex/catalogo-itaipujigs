import { getColor, loadCatalog, renderCatalog } from './catalog.js';
import { initCart } from './cart.js';
import { config } from './config.js';
import { initProductModal } from './product-modal.js';
import { whatsappContact } from './whatsapp.js';

function mountHeader() {
  const header = document.querySelector('.site-header');
  const hero = document.querySelector('.hero');
  let pending = false;

  function update() {
    pending = false;
    header.toggleAttribute('data-solid', hero.getBoundingClientRect().bottom <= header.offsetHeight);
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(update);
  }

  update();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
}

function mountMenu() {
  const button = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('#site-menu');

  function setOpen(open) {
    if (open) menu.setAttribute('data-open', 'true');
    else menu.removeAttribute('data-open');
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  }

  button.addEventListener('click', () => {
    const opening = !menu.hasAttribute('data-open');
    setOpen(opening);
    if (opening) menu.querySelector('a').focus();
  });
  window.matchMedia('(min-width: 52rem)').addEventListener('change', () => setOpen(false));
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && menu.hasAttribute('data-open') &&
        !document.querySelector('dialog[open]')) {
      setOpen(false);
      button.focus();
    }
  });
  document.addEventListener('click', event => {
    if (menu.hasAttribute('data-open') && !menu.contains(event.target) && !button.contains(event.target)) setOpen(false);
  });
}

function httpsUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

function mountContacts() {
  const links = {
    whatsapp: whatsappContact(config.whatsappNumber),
    instagram: httpsUrl(config.instagramUrl),
    facebook: httpsUrl(config.facebookUrl),
  };
  for (const [channel, url] of Object.entries(links)) {
    if (!url) continue;
    for (const link of document.querySelectorAll(`[data-contact-${channel}]`)) {
      link.href = url;
      link.hidden = false;
    }
    for (const placeholder of document.querySelectorAll(`[data-pending-${channel}]`)) {
      placeholder.hidden = true;
    }
  }
}

async function startCatalog(sections, cart, showProduct) {
  const status = document.querySelector('#catalog-status');
  try {
    const lines = await loadCatalog();
    renderCatalog(lines, document.querySelector('#line-nav'), sections);
    cart.setLines(lines);
    status.hidden = true;
    sections.addEventListener('click', event => {
      const trigger = event.target.closest('[data-product-open]');
      if (!trigger) return;
      const { lineId, colorId } = trigger.dataset;
      const product = getColor(lines, lineId, colorId);
      if (product) showProduct(product, trigger);
    });
  } catch (error) {
    status.textContent = 'Não foi possível carregar o catálogo. Atualize a página para tentar novamente.';
    status.hidden = false;
    console.error(error);
  }
}

mountHeader();
mountMenu();
mountContacts();

const cartButtons = document.querySelectorAll('[data-cart-open]');
const announcement = document.querySelector('#announcement');

function announce(message) {
  announcement.textContent = message;
}

const cart = initCart({
  dialog: document.querySelector('#cart-dialog'),
  content: document.querySelector('#cart-content'),
  counters: document.querySelectorAll('[data-cart-count]'),
  cartButtons,
  config,
  announce,
});

const showProduct = initProductModal({
  productDialog: document.querySelector('#product-dialog'),
  productContent: document.querySelector('#product-content'),
  zoomDialog: document.querySelector('#zoom-dialog'),
  zoomContent: document.querySelector('#zoom-content'),
  addItem: cart.add,
});

cartButtons.forEach(button => button.addEventListener('click', () => cart.show(button)));
startCatalog(document.querySelector('#catalog-lines'), cart, showProduct);
