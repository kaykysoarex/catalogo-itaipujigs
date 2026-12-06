import { colorLabel, productForVersion, soleHook } from './catalog.js?v=0.0.31';
import { isQuantity } from './storage.js?v=0.0.12';
import { dialogHeader, escapeHtml, icon, imageMarkup, mountDialog } from './ui.js?v=0.0.15';

const noHookValue = 'sem-anzol';
const pendingCode = 'Código comercial aguardando confirmação.';

function option(value, label = value) {
  return `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`;
}

function productVariants({ line, color, version }) {
  return color.available && (!line.versions || version) ? color.variants.filter(variant => variant.available) : [];
}

function weightsForVariants(line, variants) {
  return line.specs.weights.filter(weight => variants.some(variant => variant.weight === weight));
}

function weightOptions(weights, placeholder) {
  return option('', placeholder) + weights.map(weight => option(weight, `${weight} g`)).join('');
}

function productMedia(color, colorReference) {
  if (!color.image) return `<p class="product-photo-status">${escapeHtml(color.photoPlaceholder ?? 'Foto original em preparação.')}</p>`;
  const note = color.image.temporary ? 'Foto temporária. Imagem oficial em preparação.' :
    colorReference ? 'Foto de referência da cor.' : '';
  return `<button class="product-media__zoom" type="button" data-zoom-open aria-haspopup="dialog">
    ${imageMarkup(color.image)}
    <span class="product-media__label">${icon('zoom')} Ampliar foto</span>
  </button>${note ? `<p class="product-photo-status product-media__note">${note}</p>` : ''}`;
}

function renderProduct({ line, color, canDraft, weights, fixedWeight, fixedHook }) {
  const { hooks, lengthCm, material, trebleHooks, blade, byWeight } = line.specs;
  const { versions } = line;
  const weightSpecs = Object.values(byWeight ?? {});
  const ready = weights.length > 0;
  const weightPlaceholder = versions ? 'Selecione a versão' : ready ? 'Selecione a gramatura' : 'A confirmar';
  const pendingDetails = fixedHook || !hooks.length ? 'Gramaturas e código desta cor' : 'Gramaturas, anzóis e código desta cor';
  return `${dialogHeader({ id: 'product-title', title: colorLabel(color), kicker: `Linha ${line.name}`, closeLabel: 'Fechar detalhes da isca' })}
    <div class="dialog-body product-layout${color.image ? '' : ' product-layout--without-photo'}" data-product-layout>
      <div class="product-media" data-product-media>${productMedia(color, Boolean(versions))}</div>
      <form class="product-form" data-product-form>
        <p class="product-status" data-product-note aria-live="polite">${canDraft
          ? `${pendingDetails} aguardam confirmação. Você pode guardar a cor e a quantidade no rascunho.`
          : 'Selecione a configuração e a quantidade.'}</p>
        ${versions ? `<label class="form-field"><span>Versão</span>
          <select name="version" required>
            ${option('', 'Selecione a versão')}
            ${versions.map(version => option(version.id, version.name)).join('')}
          </select>
        </label>` : ''}
        <div class="form-options${fixedHook ? ' form-options--fixed-hook' : ''}">
          <label class="form-field"><span>Gramatura</span>
            ${fixedWeight !== null
              ? `<input name="weight" type="text" value="${escapeHtml(fixedWeight)} g" readonly>`
              : `<select name="weight" ${ready ? 'required' : 'disabled'}>
                ${weightOptions(weights, weightPlaceholder)}
              </select>`}
          </label>
          ${hooks.length ? `<label class="form-field" data-hook-field><span>Anzol</span>
            ${fixedHook
              ? `<input name="hook" type="text" value="${escapeHtml(fixedHook)}" readonly>`
              : `<select name="hook" disabled>${option('', ready ? 'Selecione a gramatura' : 'A confirmar')}</select>`}
          </label>` : ''}
        </div>
        ${byWeight ? `<div class="product-weight-specs" aria-live="polite" aria-atomic="true">
          <p><strong>Garateia</strong> <span data-weight-treble>—</span></p>
          ${weightSpecs.some(spec => spec.blade !== undefined) ? '<p><strong>Colher</strong> <span data-weight-blade>—</span></p>' : ''}
          ${weightSpecs.some(spec => spec.lengthCm !== undefined) ? '<p><strong>Comprimento aproximado</strong> <span data-weight-length>—</span></p>' : ''}
        </div>` : ''}
        ${!byWeight && trebleHooks?.length ? `<p><strong>${trebleHooks.length === 1 ? 'Garateia' : 'Garateias disponíveis'}</strong> <span data-product-treble>${escapeHtml(trebleHooks.join(' · '))}</span></p>` : ''}
        ${!byWeight && blade ? `<p><strong>Colher</strong> ${escapeHtml(blade)}</p>` : ''}
        ${!byWeight && lengthCm ? `<p class="product-length"><strong>Comprimento aproximado:</strong> ${escapeHtml(lengthCm)} cm</p>` : ''}
        ${material ? `<p><strong>Material</strong> ${escapeHtml(material)}</p>` : ''}
        <div class="form-field">
          <label for="product-quantity">Quantidade</label>
          <div class="quantity-control">
            <button type="button" data-quantity-step="-1" aria-label="Diminuir quantidade" disabled>${icon('minus')}</button>
            <input type="number" id="product-quantity" name="quantity" value="1" min="1" step="1" inputmode="numeric" required ${ready || canDraft ? '' : 'disabled'}>
            <button type="button" data-quantity-step="1" aria-label="Aumentar quantidade" ${ready || canDraft ? '' : 'disabled'}>${icon('plus')}</button>
          </div>
        </div>
        <p class="product-code"><span>Ref.</span> <strong data-product-code aria-live="polite">—</strong></p>
        <p class="dialog-note" data-product-error role="alert" hidden></p>
        <button class="button button--primary" type="submit" data-product-add ${canDraft ? '' : 'disabled'}>Adicionar à solicitação</button>
      </form>
    </div>`;
}

export function initProductModal({ productDialog, productContent, zoomDialog, zoomContent, addItem }) {
  const openProduct = mountDialog(productDialog);
  const openZoom = mountDialog(zoomDialog);

  return (product, trigger, referenceForSelection) => {
    const { line, color } = product;
    let selectedProduct = product;
    let availableVariants = productVariants(selectedProduct);
    const weights = weightsForVariants(line, availableVariants);
    const fixedWeight = !line.versions && weights.length === 1 ? weights[0] : null;
    const canDraft = !line.versions && color.available && !color.variants.length;
    const defaultHook = soleHook(line);
    const hasOtherHook = variant => variant.available && variant.hook !== defaultHook;
    const multipleHooks = color.available && (color.variants.some(hasOtherHook) ||
      color.versionOverrides?.some(override => override.variants?.some(hasOtherHook)));
    const fixedHook = multipleHooks ? null : defaultHook;
    productContent.innerHTML = renderProduct({ line, color, canDraft, weights, fixedWeight, fixedHook });

    const form = productContent.querySelector('[data-product-form]');
    const { version: versionControl, weight, hook, quantity } = form.elements;
    const layout = productContent.querySelector('[data-product-layout]');
    const media = layout.querySelector('[data-product-media]');
    const hookField = form.querySelector('[data-hook-field]');
    const note = form.querySelector('[data-product-note]');
    const code = form.querySelector('[data-product-code]');
    const add = form.querySelector('[data-product-add]');
    const minus = form.querySelector('[data-quantity-step="-1"]');
    const plus = form.querySelector('[data-quantity-step="1"]');
    const error = form.querySelector('[data-product-error]');
    const treble = form.querySelector('[data-product-treble]');
    const { byWeight } = line.specs;
    const weightTreble = form.querySelector('[data-weight-treble]');
    const weightBlade = form.querySelector('[data-weight-blade]');
    const weightLength = form.querySelector('[data-weight-length]');
    let variant = null;

    const selectedWeight = () => fixedWeight ?? Number(weight.value);
    const selection = () => ({
      lineId: line.id,
      colorId: color.id,
      ...(selectedProduct.version ? { versionId: selectedProduct.version.id } : {}),
      weight: variant?.weight ?? null,
      hook: variant?.hook ?? null,
    });

    function updateSelection() {
      const chosenWeight = selectedWeight();
      const chosenHook = hook && hook.value !== noHookValue ? hook.value : null;
      variant = availableVariants.find(item => item.weight === chosenWeight && item.hook === chosenHook);
      const reference = variant ? referenceForSelection(selection()) : null;

      if (byWeight) {
        const spec = variant && byWeight[variant.weight];
        weightTreble.textContent = spec?.trebleHook ?? '—';
        if (weightBlade) weightBlade.textContent = spec?.blade ?? '—';
        if (weightLength) weightLength.textContent = spec?.lengthCm ? `${spec.lengthCm} cm` : '—';
      }
      if (!canDraft) {
        if (versionControl && !selectedProduct.version) note.textContent = 'Selecione a versão para consultar as gramaturas.';
        else if (!availableVariants.length) note.textContent = 'Esta cor está indisponível para solicitação.';
        else if (byWeight && !variant) {
          note.textContent = weightLength && !weightBlade
            ? 'Selecione a gramatura para ver a garateia e o comprimento.'
            : 'Selecione a gramatura para ver as especificações.';
        }
        else if (!variant) note.textContent = 'Selecione a configuração e a quantidade.';
        else if (!color.officialNumber) {
          note.textContent = 'A identificação da cor ainda aguarda confirmação.';
        } else if (!reference) note.textContent = pendingCode;
        else note.textContent = 'Confira a quantidade antes de adicionar a isca.';
      }
      code.textContent = reference ?? (variant || canDraft ? 'A confirmar' : '—');
      add.textContent = !reference && (variant || canDraft) ? 'Guardar no rascunho' : 'Adicionar ao carrinho';
      add.disabled = (!canDraft && !variant) || !isQuantity(quantity.valueAsNumber);
      minus.disabled = quantity.disabled || !(quantity.valueAsNumber > 1);
      plus.disabled = quantity.disabled || quantity.valueAsNumber >= Number.MAX_SAFE_INTEGER;
      error.hidden = true;
    }

    function updateHooks() {
      const options = availableVariants.filter(item => item.weight === selectedWeight());
      const previousHook = hook.value;
      hook.disabled = !options.length;
      hookField.hidden = options.length === 1 && options[0].hook === null;
      hook.innerHTML = option('', weight.value ? 'Selecione' : 'Selecione a gramatura') + options
        .map(item => item.hook === null ? option(noHookValue, 'Não aplicável') : option(item.hook)).join('');

      if (options.length === 1) hook.selectedIndex = 1;
      else if ([...hook.options].some(item => item.value === previousHook)) hook.value = previousHook;
      updateSelection();
    }

    const updateWeightSelection = hook && !fixedHook ? updateHooks : updateSelection;

    versionControl?.addEventListener('change', () => {
      const previousImage = selectedProduct.color.image;
      const previousWeight = weight.value;
      selectedProduct = productForVersion(product, versionControl.value);
      availableVariants = productVariants(selectedProduct);
      const versionWeights = weightsForVariants(line, availableVariants);
      const ready = versionWeights.length > 0;
      const placeholder = selectedProduct.version ? (ready ? 'Selecione a gramatura' : 'Indisponível') : 'Selecione a versão';
      weight.innerHTML = weightOptions(versionWeights, placeholder);
      weight.value = versionWeights.includes(Number(previousWeight)) ? previousWeight : '';
      weight.disabled = quantity.disabled = !ready;
      weight.required = ready;

      const { image } = selectedProduct.color;
      if (image !== previousImage) {
        media.innerHTML = productMedia(selectedProduct.color, image === color.image);
        layout.classList.toggle('product-layout--without-photo', !image);
      }
      if (treble) {
        const options = selectedProduct.version?.trebleHooks ?? line.specs.trebleHooks;
        treble.textContent = options.join(' · ');
        treble.parentElement.hidden = options.length === 0;
      }
      updateWeightSelection();
    });
    weight.addEventListener('change', updateWeightSelection);
    hook?.addEventListener('change', updateSelection);
    quantity.addEventListener('input', updateSelection);
    for (const button of [minus, plus]) {
      button.addEventListener('click', () => {
        const next = isQuantity(quantity.valueAsNumber)
          ? quantity.valueAsNumber + Number(button.dataset.quantityStep) : 1;
        if (isQuantity(next)) quantity.value = next;
        updateSelection();
      });
    }

    media.addEventListener('click', event => {
      const zoom = event.target.closest('[data-zoom-open]');
      if (!zoom) return;
      zoomContent.innerHTML = `${dialogHeader({ id: 'zoom-title', title: colorLabel(color), kicker: `Linha ${line.name}`, closeLabel: 'Fechar ampliação da foto' })}
        <div class="zoom-image">${imageMarkup(selectedProduct.color.image)}</div>`;
      openZoom(zoom);
    });

    form.addEventListener('submit', event => {
      event.preventDefault();
      if ((!canDraft && !variant) || !isQuantity(quantity.valueAsNumber)) return;

      const didAdd = addItem({ ...selection(), quantity: quantity.valueAsNumber });
      if (didAdd) productDialog.close();
      else {
        error.textContent = 'Confira a quantidade. O total excede o limite da lista.';
        error.hidden = false;
      }
    });

    if (fixedWeight !== null) updateWeightSelection();
    else updateSelection();
    openProduct(trigger);
  };
}
