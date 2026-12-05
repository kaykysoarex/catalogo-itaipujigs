import { colorLabel, resolveSelection, soleHook } from './catalog.js?v=0.0.25';
import { isQuantity, loadDraft, saveDraft, selectionKey } from './storage.js?v=0.0.12';
import { dialogHeader, escapeHtml, icon, imageMarkup, mountDialog, unitsLabel } from './ui.js?v=0.0.15';
import { prepareWhatsApp } from './whatsapp.js?v=0.0.21';

function totalUnits(items) {
  return items.reduce((total, item) => total + item.quantity, 0);
}

function entryDetails({ item, line, color, variant, weightSpecs }) {
  if (item.weight === null) {
    const status = color?.available && color.variants.some(option => option.available)
      ? 'Escolha uma configuração no catálogo' : 'Configuração a confirmar';
    return [soleHook(line), status].filter(Boolean).join(' · ');
  }
  const specs = [`${item.weight} g`];
  if (item.hook && (!line || line.specs.hooks.includes(item.hook))) specs.push(item.hook);
  if (weightSpecs) {
    specs.push(`Garateia ${weightSpecs.trebleHook}`);
    if (weightSpecs.blade) specs.push(`Colher ${weightSpecs.blade}`);
    if (weightSpecs.lengthCm) specs.push(`${weightSpecs.lengthCm} cm (aprox.)`);
  }
  if (!variant) specs.push('Disponibilidade a confirmar');
  else if (!color?.officialNumber || !variant.commercialCode) specs.push('Referência a confirmar');
  else specs.push(`Código ${variant.commercialCode}`);
  return specs.join(' · ');
}

function reviewWeights({ line, color, variant }) {
  const hook = soleHook(line);
  if (variant || !color?.available || !hook) return [];
  return line.specs.weights.filter(weight => color.variants.some(option =>
    option.available && option.weight === weight && option.hook === hook));
}

function renderCartItem(entry, index) {
  const { item, line, color, version } = entry;
  const title = color ? colorLabel(color) : 'Variação indisponível';
  const accessibleTitle = escapeHtml(version ? `${title}, ${line.name} ${version.name}` : title);
  const model = line ? `Linha ${line.name}${version ? ` — ${version.name}` : ''}` : 'Item salvo';
  const photo = color?.thumbnail ?? color?.image;
  const weights = reviewWeights(entry);

  return `<li class="cart-item" data-cart-row="${index}">
    ${photo ? imageMarkup(photo, { className: 'cart-item__image' }) : ''}
    <div class="cart-item__info">
      <p class="cart-item__line">${escapeHtml(model)}</p>
      <h3>${escapeHtml(title)}</h3>
      <p class="cart-item__spec">${weights.length
        ? `${item.weight ? `Gramatura anterior: ${item.weight} g. ` : ''}Revise a configuração deste item.`
        : escapeHtml(entryDetails(entry))}</p>
      ${weights.length ? `<label class="form-field cart-item__review"><span>Confirme a gramatura</span>
        <select data-cart-action="review-weight">
          <option value="">Selecione a gramatura</option>
          ${weights.map(weight => `<option value="${weight}">${weight} g</option>`).join('')}
        </select>
      </label>` : ''}
    </div>
    <div class="cart-item__actions">
      <div class="quantity-control">
        <button type="button" data-cart-action="decrease" aria-label="Diminuir quantidade de ${accessibleTitle}" ${item.quantity === 1 ? 'disabled' : ''}>${icon('minus')}</button>
        <input type="number" data-cart-action="quantity" aria-label="Quantidade de ${accessibleTitle}" min="1" step="1" inputmode="numeric" value="${item.quantity}">
        <button type="button" data-cart-action="increase" aria-label="Aumentar quantidade de ${accessibleTitle}" ${item.quantity === Number.MAX_SAFE_INTEGER ? 'disabled' : ''}>${icon('plus')}</button>
      </div>
      <button type="button" class="cart-item__remove" data-cart-action="remove" aria-label="Remover ${accessibleTitle}">Remover</button>
    </div>
  </li>`;
}

function renderCart(entries, itemTotal, delivery, persistent) {
  const deliveryNote = delivery.reason ? `<p class="dialog-note" id="whatsapp-status">${escapeHtml(delivery.reason)}</p>` : '';
  const sendControl = delivery.url
    ? `<a class="button button--primary" href="${escapeHtml(delivery.url)}" target="_blank" rel="noopener noreferrer">${icon('whatsapp')} Enviar pelo WhatsApp</a>`
    : `<button class="button button--primary" type="button" ${delivery.reason ? 'aria-describedby="whatsapp-status"' : ''} disabled>${icon('whatsapp')} Enviar pelo WhatsApp</button>`;

  return `${dialogHeader({ id: 'cart-title', title: 'Solicitação de orçamento', kicker: 'Itaipu Jigs', closeLabel: 'Fechar solicitação' })}
    <div class="dialog-body cart-body">
      <p class="dialog-note" data-storage-note ${persistent ? 'hidden' : ''}>O navegador bloqueou o armazenamento. A lista ficará disponível enquanto esta página estiver aberta.</p>
      ${entries.length
        ? `<ul class="cart-items">${entries.map(renderCartItem).join('')}</ul>`
        : `<div class="cart-empty">${icon('bag')}<h3>Sua lista está vazia</h3><p>Selecione uma cor no catálogo para montar sua solicitação.</p><button class="button button--secondary" type="button" data-close-dialog>Continuar explorando</button></div>`}
      <p class="dialog-note" data-cart-error role="alert" hidden></p>
    </div>
    <footer class="dialog-footer cart-footer">
      <div class="cart-summary"><span>Total de iscas</span><strong data-cart-total>${new Intl.NumberFormat('pt-BR').format(itemTotal)}</strong></div>
      ${deliveryNote}
      ${sendControl}
      ${entries.length ? '<button class="cart-clear" type="button" data-cart-action="clear">Limpar carrinho</button>' : ''}
    </footer>`;
}

export function initCart({ dialog, content, config, announce, counters, cartButtons }) {
  let items = [];
  let persistent = true;
  let hasUnstoredChanges = false;
  let lines;
  const headerButton = Array.from(cartButtons).find(button => !button.hasAttribute('data-cart-when-filled'));
  const open = mountDialog(dialog, headerButton);

  function refreshCart(refreshDialog = true) {
    const count = totalUnits(items);
    counters.forEach(counter => { counter.textContent = count; });
    const units = unitsLabel(count);
    cartButtons.forEach(button => {
      button.setAttribute('aria-label', `${button.dataset.cartLabel ?? 'Solicitação de orçamento'}, ${units}`);
      if (button.hasAttribute('data-cart-when-filled')) button.toggleAttribute('hidden', count === 0);
    });
    if (refreshDialog && dialog.open) render();
  }

  function entriesForQuote() {
    return items.map(item => ({ item, ...(lines && resolveSelection(lines, item)) }));
  }

  function render() {
    const entries = entriesForQuote();
    const delivery = prepareWhatsApp(entries, config.whatsappNumber);
    content.innerHTML = renderCart(entries, totalUnits(items), delivery, persistent);
  }

  function persist(refreshDialog = true) {
    persistent = saveDraft(config.storageKey, items);
    hasUnstoredChanges = !persistent;
    refreshCart(refreshDialog);
  }

  function isAvailableProduct(item) {
    const { line, color, version, variant } = resolveSelection(lines, item);
    if (line?.specs.byWeight) return Boolean(variant);
    return color?.available && ((!version && !color.variants.length) || color.variants.some(option => option.available));
  }

  function restoreDraft() {
    if (!hasUnstoredChanges) {
      const draft = loadDraft(config.storageKey, lines ? isAvailableProduct : undefined);
      persistent = draft.persistent;
      if (persistent) items = draft.items;
    }
    if (!persistent && lines) items = items.filter(isAvailableProduct);
    refreshCart();
  }

  function setLines(catalog) {
    lines = catalog;
    restoreDraft();
  }

  function add(item) {
    if (!isQuantity(totalUnits(items) + item.quantity)) return false;
    const identifier = selectionKey(item);
    const existing = items.find(entry => selectionKey(entry) === identifier);
    if (existing) existing.quantity += item.quantity;
    else items.push(item);
    persist();
    announce(`${unitsLabel(item.quantity)} ${item.quantity === 1 ? 'adicionada' : 'adicionadas'} à solicitação. Total de ${unitsLabel(totalUnits(items))}.`);
    return true;
  }

  function reviewSelection(index, weight) {
    const item = items[index];
    if (!item) return;
    const selection = { ...item, weight, hook: soleHook(lines.get(item.lineId)) };
    if (!resolveSelection(lines, selection).variant) return;

    const identifier = selectionKey(selection);
    const existing = items.find(entry => entry !== item && selectionKey(entry) === identifier);
    if (existing) {
      existing.quantity += item.quantity;
      items.splice(index, 1);
    } else items[index] = selection;

    persist();
    const revisedIndex = items.indexOf(existing ?? selection);
    content.querySelector(`[data-cart-row="${revisedIndex}"] input`)?.focus({ preventScroll: true });
    announce(`Gramatura atualizada para ${weight} g.`);
  }

  function show(trigger) {
    render();
    open(trigger);
  }

  function reportQuantityError() {
    const error = content.querySelector('[data-cart-error]');
    error.textContent = 'Informe uma quantidade inteira maior que zero dentro do limite da lista.';
    error.hidden = false;
  }

  function changeQuantity(index, quantity, action) {
    const item = items[index];
    const row = content.querySelector(`[data-cart-row="${index}"]`);
    const input = row.querySelector('input');
    if (!isQuantity(quantity) || !isQuantity(totalUnits(items) - item.quantity + quantity)) {
      if (action !== 'input') {
        input.value = item.quantity;
        reportQuantityError();
      }
      return;
    }
    if (item.quantity !== quantity) {
      item.quantity = quantity;
      persist(false);
    }

    if (action !== 'input') input.value = quantity;
    const decrease = row.querySelector('[data-cart-action="decrease"]');
    const increase = row.querySelector('[data-cart-action="increase"]');
    decrease.disabled = quantity === 1;
    increase.disabled = quantity === Number.MAX_SAFE_INTEGER;
    if ((action === 'decrease' && decrease.disabled) || (action === 'increase' && increase.disabled)) {
      input.focus({ preventScroll: true });
    }

    content.querySelector('[data-cart-total]').textContent = new Intl.NumberFormat('pt-BR').format(totalUnits(items));
    content.querySelector('[data-storage-note]').hidden = persistent;
    content.querySelector('[data-cart-error]').hidden = true;
    const sendLink = content.querySelector('.cart-footer a');
    if (sendLink) sendLink.href = prepareWhatsApp(entriesForQuote(), config.whatsappNumber).url;
  }

  content.addEventListener('click', event => {
    const control = event.target.closest('button[data-cart-action]');
    if (!control) return;

    const action = control.dataset.cartAction;
    if (action === 'clear') {
      if (!window.confirm('Remover todos os itens do carrinho?')) return;
      items = [];
      persist();
      content.querySelector('.dialog-close').focus();
      announce('Carrinho limpo.');
      return;
    }

    const index = Number(control.closest('[data-cart-row]').dataset.cartRow);
    if (action === 'remove') {
      items.splice(index, 1);
      persist();
      const nextIndex = Math.min(index, items.length - 1);
      const next = content.querySelector(`[data-cart-row="${nextIndex}"] [data-cart-action="remove"]`);
      (next ?? content.querySelector('.dialog-close')).focus({ preventScroll: true });
      announce(`Item removido. Total de ${unitsLabel(totalUnits(items))}.`);
    } else {
      const step = action === 'increase' ? 1 : -1;
      changeQuantity(index, items[index].quantity + step, action);
    }
  });

  function editQuantity(event) {
    const input = event.target.closest('[data-cart-action="quantity"]');
    if (!input) return;
    const index = Number(input.closest('[data-cart-row]').dataset.cartRow);
    changeQuantity(index, input.valueAsNumber, event.type);
  }

  content.addEventListener('input', editQuantity);
  content.addEventListener('change', event => {
    const review = event.target.closest('select[data-cart-action="review-weight"]');
    if (!review) {
      editQuantity(event);
      return;
    }
    const index = Number(review.closest('[data-cart-row]').dataset.cartRow);
    reviewSelection(index, Number(review.value));
  });

  window.addEventListener('storage', event => {
    if (lines === undefined || (event.key !== config.storageKey && event.key !== null)) return;
    restoreDraft();
  });

  refreshCart();
  return { add, setLines, show };
}
