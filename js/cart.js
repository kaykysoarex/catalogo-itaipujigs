import { colorLabel, getColor, resolveSelection, soleHook } from './catalog.js?v=0.0.27';
import { isQuantity, loadDraft, saveDraft, selectionKey } from './storage.js?v=0.0.12';
import { dialogHeader, escapeHtml, icon, imageMarkup, mountDialog, unitsLabel } from './ui.js?v=0.0.15';
import { prepareWhatsApp } from './whatsapp.js?v=0.0.27';

const invalidQuantity = 'Informe uma quantidade inteira maior que zero dentro do limite do carrinho.';
const quantityInput = '[data-cart-action="quantity"]';

function totalUnits(items) {
  return items.reduce((total, item) => total + item.quantity, 0);
}

function entryDetails({ item, line, color, variant, weightSpecs, reference }) {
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
  else specs.push(reference ? `Ref.:\u00a0${reference}` : 'Referência a confirmar');
  return specs.join(' · ');
}

function reviewHook(line, hook) {
  return soleHook(line) ?? (line.specs.hooks.includes(hook) ? hook : null);
}

function reviewWeights({ item, line, color, version, variant }) {
  if (variant || !color?.available || (line.versions && !version)) return [];
  const hook = reviewHook(line, item.hook);
  return line.specs.weights.filter(weight => color.variants.some(option =>
    option.available && option.weight === weight && option.hook === hook));
}

function renderCartItem(entry, index) {
  const { item, line, color, version } = entry;
  const title = color ? colorLabel(color) : 'Variação indisponível';
  const accessibleTitle = escapeHtml(line ? [title, line.name, version?.name].filter(Boolean).join(', ') : title);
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
  return `${dialogHeader({ id: 'cart-title', title: 'Meu carrinho', kicker: 'Itaipu Jigs', closeLabel: 'Fechar carrinho' })}
    <div class="dialog-body cart-body">
      <p class="dialog-note" data-storage-note ${persistent ? 'hidden' : ''}>O navegador bloqueou o armazenamento. A lista ficará disponível enquanto esta página estiver aberta.</p>
      <label class="form-field cart-copy" data-cart-copy-fallback hidden>
        <span>Selecione e copie o texto do pedido</span>
        <textarea rows="5" data-cart-copy-text readonly></textarea>
      </label>
      ${entries.length
        ? `<ul class="cart-items">${entries.map(renderCartItem).join('')}</ul>`
        : `<div class="cart-empty">${icon('bag')}<h3>Seu carrinho está vazio</h3><p>Selecione uma cor no catálogo para montar seu pedido.</p><button class="button button--secondary" type="button" data-close-dialog>Continuar explorando</button></div>`}
    </div>
    <footer class="dialog-footer cart-footer">
      <div class="cart-summary"><span>Total de iscas</span><strong data-cart-total>${new Intl.NumberFormat('pt-BR').format(itemTotal)}</strong></div>
      <p class="dialog-note" id="whatsapp-status" role="status" ${delivery.reason ? '' : 'hidden'}>${escapeHtml(delivery.reason)}</p>
      <div class="cart-checkout">
        <button class="button button--primary cart-send" type="button" data-cart-action="send" aria-describedby="whatsapp-status" ${delivery.url ? '' : 'disabled'}>${icon('whatsapp')} Enviar pedido pelo WhatsApp</button>
        <button class="button button--secondary" type="button" data-cart-action="copy" aria-describedby="whatsapp-status" ${delivery.message ? '' : 'disabled'}>Copiar pedido</button>
      </div>
      <p class="cart-copy-status" data-cart-copy-status role="status"></p>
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

  function entriesForOrder() {
    return items.map(item => {
      if (!lines) return { item };
      const entry = resolveSelection(lines, item);
      const product = entry.color ? {} : getColor(lines, item.lineId, item.colorId);
      return { item, ...product, ...entry };
    });
  }

  function deliveryFor(entries) {
    return prepareWhatsApp(entries, config.whatsappNumber, config.whatsappVerified);
  }

  function render() {
    const entries = entriesForOrder();
    content.innerHTML = renderCart(entries, totalUnits(items), deliveryFor(entries), persistent);
  }

  function currentDelivery() {
    if (content.querySelector(`${quantityInput}[aria-invalid="true"]`)) {
      return { url: null, message: null, reason: invalidQuantity };
    }
    return deliveryFor(entriesForOrder());
  }

  function updateCheckout() {
    const delivery = currentDelivery();
    const status = content.querySelector('#whatsapp-status');
    status.textContent = delivery.reason;
    status.hidden = !delivery.reason;
    content.querySelector('[data-cart-action="send"]').disabled = !delivery.url;
    content.querySelector('[data-cart-action="copy"]').disabled = !delivery.message;
    content.querySelector('[data-cart-copy-status]').textContent = '';
    content.querySelector('[data-cart-copy-fallback]').hidden = true;
    content.querySelector('[data-cart-copy-text]').value = '';
  }

  async function checkout(action) {
    const { url, message } = currentDelivery();
    if (action === 'send') {
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    if (!message) return;

    const status = content.querySelector('[data-cart-copy-status]');
    status.textContent = '';
    let copied = false;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(message);
        copied = true;
      }
    } catch {
      // The selectable order remains available when browser permissions block copying.
    }
    if (!dialog.open || !status.isConnected || currentDelivery().message !== message) return;
    if (copied) {
      content.querySelector('[data-cart-copy-fallback]').hidden = true;
      status.textContent = 'Pedido copiado.';
      return;
    }

    const field = content.querySelector('[data-cart-copy-text]');
    content.querySelector('[data-cart-copy-fallback]').hidden = false;
    field.value = message;
    field.focus();
    field.select();
  }

  function persist(refreshDialog = true) {
    persistent = saveDraft(config.storageKey, items);
    hasUnstoredChanges = !persistent;
    refreshCart(refreshDialog);
  }

  function isAvailableProduct(item) {
    return getColor(lines, item.lineId, item.colorId)?.color.available === true;
  }

  function cartKey(item) {
    return (lines && resolveSelection(lines, item).reference) ?? selectionKey(item);
  }

  function restoreDraft() {
    if (!hasUnstoredChanges) {
      const draft = loadDraft(config.storageKey, lines ? isAvailableProduct : undefined);
      persistent = draft.persistent;
      if (persistent) {
        const byKey = new Map();
        for (const item of draft.items) {
          const key = cartKey(item);
          const existing = byKey.get(key);
          if (existing) existing.quantity += item.quantity;
          else byKey.set(key, item);
        }
        items = [...byKey.values()];
      }
    }
    if (!persistent && lines) items = items.filter(isAvailableProduct);
    refreshCart();
  }

  function setLines(catalog) {
    lines = catalog;
    restoreDraft();
  }

  function add(item) {
    if (!isQuantity(item.quantity) || !isQuantity(totalUnits(items) + item.quantity)) return false;
    const identifier = cartKey(item);
    const existing = items.find(entry => cartKey(entry) === identifier);
    if (existing) existing.quantity += item.quantity;
    else items.push(item);
    persist();
    announce(`${unitsLabel(item.quantity)} ${item.quantity === 1 ? 'adicionada' : 'adicionadas'} ao carrinho. Total de ${unitsLabel(totalUnits(items))}.`);
    return true;
  }

  function reviewSelection(index, weight) {
    const item = items[index];
    if (!item) return;
    const selection = { ...item, weight, hook: reviewHook(lines.get(item.lineId), item.hook) };
    if (!resolveSelection(lines, selection).variant) return;

    const identifier = cartKey(selection);
    const existing = items.find(entry => entry !== item && cartKey(entry) === identifier);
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

  function changeQuantity(index, quantity, action) {
    const item = items[index];
    const row = content.querySelector(`[data-cart-row="${index}"]`);
    const input = row.querySelector(quantityInput);
    if (!isQuantity(quantity) || !isQuantity(totalUnits(items) - item.quantity + quantity)) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', 'whatsapp-status');
      updateCheckout();
      return;
    }
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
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
    updateCheckout();
  }

  content.addEventListener('click', event => {
    const control = event.target.closest('button[data-cart-action]');
    if (!control) return;

    const action = control.dataset.cartAction;
    if (action === 'send' || action === 'copy') {
      checkout(action);
      return;
    }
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
    const input = event.target.closest(quantityInput);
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
