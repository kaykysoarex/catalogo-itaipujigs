import { getColor, hasPendingPhotos, loadCatalog, renderCatalog, resolveSelection } from './catalog.js?v=0.0.30';
import { initCart } from './cart.js?v=0.0.30';
import { config } from './config.js?v=0.0.27';
import { initProductModal } from './product-modal.js?v=0.0.30';
import { whatsappContact } from './whatsapp.js?v=0.0.27';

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
    whatsapp: whatsappContact(config.whatsappNumber, config.whatsappVerified),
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

function mountLineNavigation(navigation, sections) {
  const destination = document.getElementById(window.location.hash.slice(1));
  if (destination?.parentElement === sections) destination.scrollIntoView({ behavior: 'instant' });

  const links = new Map([...navigation.querySelectorAll('a.line-link')].map(link => [link.hash.slice(1), link]));
  if (!links.size || !('IntersectionObserver' in window)) return;

  const header = document.querySelector('.site-header');
  let observer;
  let activeLink;

  function observeLines() {
    observer?.disconnect();
    const visible = new Set();
    const height = Math.max(1, window.innerHeight);
    const point = Math.min(height - 1, Math.max(header.offsetHeight + 16, Math.floor(height / 3)));
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      }
      const nextLink = links.get(visible.values().next().value);
      if (activeLink === nextLink) return;
      activeLink?.removeAttribute('aria-current');
      nextLink?.setAttribute('aria-current', 'location');
      activeLink = nextLink;
    }, { rootMargin: `-${point}px 0px -${height - point - 1}px 0px` });
    for (const section of sections.children) observer.observe(section);
  }

  observeLines();
  window.addEventListener('resize', observeLines, { passive: true });
}

function mountPhotoUpdate(lines) {
  if (!hasPendingPhotos(lines)) return;

  document.querySelector('[data-photo-update-indicator]').hidden = false;
  const notice = document.querySelector('[data-photo-update-notice]');
  const key = 'itaipu-jigs:photo-notice:dismissed';
  try {
    if (sessionStorage.getItem(key)) return;
  } catch {
    // The notice can still be closed on this page if storage is unavailable.
  }

  notice.hidden = false;
  notice.querySelector('[data-photo-update-close]').addEventListener('click', () => {
    notice.hidden = true;
    document.querySelector('#line-nav-title').focus({ preventScroll: true });
    try {
      sessionStorage.setItem(key, '1');
    } catch {
      // Closing remains effective until this page is reloaded.
    }
  });
}

async function startCatalog(sections, cart, showProduct) {
  const status = document.querySelector('#catalog-status');
  try {
    const lines = await loadCatalog();
    const navigation = document.querySelector('#line-nav');
    renderCatalog(lines, navigation, sections);
    mountPhotoUpdate(lines);
    mountLineNavigation(navigation, sections);
    cart.setLines(lines);
    status.hidden = true;
    const referenceForSelection = selection => resolveSelection(lines, selection).reference;
    sections.addEventListener('click', event => {
      const trigger = event.target.closest('[data-product-open]');
      if (!trigger) return;
      const { lineId, colorId } = trigger.dataset;
      const product = getColor(lines, lineId, colorId);
      if (product) showProduct(product, trigger, referenceForSelection);
    });
  } catch (error) {
    cart.setLines(null);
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
