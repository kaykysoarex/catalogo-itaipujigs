import { colorLabel, soleHook } from './catalog.js';
import { isQuantity } from './storage.js';
import { dialogHeader, escapeHtml, icon, imageMarkup, mountDialog } from './ui.js';

const noHookValue = 'sem-anzol';
const pendingCode = 'Código comercial aguardando confirmação.';

function option(value, label = value) {
  return `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`;
}

function renderProduct({ line, color, canDraft, availableVariants, fixedHook }) {
  const { weights: modelWeights, lengthCm, material } = line.specs;
  const weights = modelWeights.filter(weight => availableVariants.some(variant => variant.weight === weight));
  const ready = weights.length > 0;
  const pendingDetails = fixedHook ? 'Gramaturas e código desta cor' : 'Gramaturas, anzóis e código desta cor';
  return `${dialogHeader({ id: 'product-title', title: colorLabel(color), kicker: `Linha ${line.name}`, closeLabel: 'Fechar detalhes da isca' })}
    <div class="dialog-body product-layout${color.image ? '' : ' product-layout--without-photo'}">
      ${color.image ? `<div class="product-media">
        <button class="product-media__zoom" type="button" data-zoom-open aria-haspopup="dialog">
          ${imageMarkup(color.image)}
          <span class="product-media__label">${icon('zoom')} Ampliar foto</span>
        </button>
      </div>` : `<p class="product-photo-status">${escapeHtml(color.photoPlaceholder ?? 'Foto original em preparação.')}</p>`}
      <form class="product-form" data-product-form>
        <p class="product-status" data-product-note aria-live="polite">${canDraft
          ? `${pendingDetails} aguardam confirmação. Você pode guardar a cor e a quantidade no rascunho.`
          : 'Selecione a configuração e a quantidade.'}</p>
        <div class="form-options${fixedHook ? ' form-options--fixed-hook' : ''}">
          <label class="form-field"><span>Gramatura</span>
            <select name="weight" ${ready ? 'required' : 'disabled'}>
              ${option('', ready ? 'Selecione a gramatura' : 'A confirmar')}
              ${weights.map(weight => option(weight, `${weight} g`)).join('')}
            </select>
          </label>
          <label class="form-field" data-hook-field><span>Anzol</span>
            ${fixedHook
              ? `<input name="hook" type="text" value="${escapeHtml(fixedHook)}" readonly>`
              : `<select name="hook" disabled>${option('', ready ? 'Selecione a gramatura' : 'A confirmar')}</select>`}
          </label>
        </div>
        ${lengthCm ? `<p class="product-length"><strong>Comprimento aproximado:</strong> ${escapeHtml(lengthCm)} cm</p>` : ''}
        ${material ? `<p><strong>Material</strong> ${escapeHtml(material)}</p>` : ''}
        <div class="form-field">
          <label for="product-quantity">Quantidade</label>
          <div class="quantity-control">
            <button type="button" data-quantity-step="-1" aria-label="Diminuir quantidade" disabled>${icon('minus')}</button>
            <input type="number" id="product-quantity" name="quantity" value="1" min="1" step="1" inputmode="numeric" required ${ready || canDraft ? '' : 'disabled'}>
            <button type="button" data-quantity-step="1" aria-label="Aumentar quantidade" ${ready || canDraft ? '' : 'disabled'}>${icon('plus')}</button>
          </div>
        </div>
        <p class="product-code">Código comercial <strong data-product-code aria-live="polite">A confirmar</strong></p>
        <p class="dialog-note" data-product-error role="alert" hidden></p>
        <button class="button button--primary" type="submit" data-product-add ${canDraft ? '' : 'disabled'}>Adicionar à solicitação</button>
      </form>
    </div>`;
}

export function initProductModal({ productDialog, productContent, zoomDialog, zoomContent, addItem }) {
  const openProduct = mountDialog(productDialog);
  const openZoom = mountDialog(zoomDialog);

  return ({ line, color }, trigger) => {
    const availableVariants = color.available ? color.variants.filter(variant => variant.available) : [];
    const canDraft = color.available && !color.variants.length;
    const allCodesPending = availableVariants.length > 0 && availableVariants.every(variant => !variant.commercialCode);
    const defaultHook = soleHook(line);
    const fixedHook = availableVariants.every(variant => variant.hook === defaultHook) ? defaultHook : null;
    productContent.innerHTML = renderProduct({ line, color, canDraft, availableVariants, fixedHook });

    const form = productContent.querySelector('[data-product-form]');
    const { weight, hook, quantity } = form.elements;
    const hookField = form.querySelector('[data-hook-field]');
    const note = form.querySelector('[data-product-note]');
    const code = form.querySelector('[data-product-code]');
    const add = form.querySelector('[data-product-add]');
    const minus = form.querySelector('[data-quantity-step="-1"]');
    const plus = form.querySelector('[data-quantity-step="1"]');
    const error = form.querySelector('[data-product-error]');
    const zoom = productContent.querySelector('[data-zoom-open]');
    let variant = null;

    function updateSelection() {
      const chosenWeight = Number(weight.value);
      const chosenHook = hook.value === noHookValue ? null : hook.value;
      variant = availableVariants.find(item => item.weight === chosenWeight && item.hook === chosenHook);

      if (!canDraft) {
        if (!availableVariants.length) note.textContent = 'Esta cor está indisponível para solicitação.';
        else if (variant ? !variant.commercialCode : allCodesPending) note.textContent = pendingCode;
        else if (!variant) note.textContent = 'Selecione a configuração e a quantidade.';
        else if (!color.officialNumber) {
          note.textContent = 'A identificação da cor ainda aguarda confirmação.';
        } else note.textContent = 'Confira a quantidade antes de adicionar a isca.';
      }
      code.textContent = variant?.commercialCode ?? 'A confirmar';
      add.disabled = (!canDraft && !variant) || !isQuantity(quantity.valueAsNumber);
      minus.disabled = quantity.disabled || !(quantity.valueAsNumber > 1);
      plus.disabled = quantity.disabled || quantity.valueAsNumber >= Number.MAX_SAFE_INTEGER;
      error.hidden = true;
    }

    function updateHooks() {
      const options = availableVariants.filter(item => item.weight === Number(weight.value));
      const previousHook = hook.value;
      hook.disabled = !options.length;
      hookField.hidden = options.length === 1 && options[0].hook === null;
      hook.innerHTML = option('', weight.value ? 'Selecione' : 'Selecione a gramatura') + options
        .map(item => item.hook === null ? option(noHookValue, 'Não aplicável') : option(item.hook)).join('');

      if (options.length === 1) hook.selectedIndex = 1;
      else if ([...hook.options].some(item => item.value === previousHook)) hook.value = previousHook;
      updateSelection();
    }

    weight.addEventListener('change', fixedHook ? updateSelection : updateHooks);
    hook.addEventListener('change', updateSelection);
    quantity.addEventListener('input', updateSelection);
    for (const button of [minus, plus]) {
      button.addEventListener('click', () => {
        const next = isQuantity(quantity.valueAsNumber)
          ? quantity.valueAsNumber + Number(button.dataset.quantityStep) : 1;
        if (isQuantity(next)) quantity.value = next;
        updateSelection();
      });
    }

    zoom?.addEventListener('click', () => {
      zoomContent.innerHTML = `${dialogHeader({ id: 'zoom-title', title: colorLabel(color), kicker: `Linha ${line.name}`, closeLabel: 'Fechar ampliação da foto' })}
        <div class="zoom-image">${imageMarkup(color.image)}</div>`;
      openZoom(zoom);
    });

    form.addEventListener('submit', event => {
      event.preventDefault();
      if ((!canDraft && !variant) || !isQuantity(quantity.valueAsNumber)) return;

      const didAdd = addItem({
        lineId: line.id,
        colorId: color.id,
        weight: variant?.weight ?? null,
        hook: variant?.hook ?? null,
        quantity: quantity.valueAsNumber,
      });
      if (didAdd) productDialog.close();
      else {
        error.textContent = 'Confira a quantidade. O total excede o limite da lista.';
        error.hidden = false;
      }
    });

    updateSelection();
    openProduct(trigger);
  };
}
