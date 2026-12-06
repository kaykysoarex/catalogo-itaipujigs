import { escapeHtml, icon, imageMarkup } from './ui.js?v=0.0.15';
import { commercialDetails } from './references.js?v=0.0.27';
import { selectionKey } from './storage.js?v=0.0.12';

const identifierPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const textValue = value => typeof value === 'string' && value.trim().length > 0;
const identifier = value => typeof value === 'string' && identifierPattern.test(value);
const measurementValue = value => Number.isFinite(value) && value > 0;
const optionalText = value => value === null || textValue(value);
const openableColor = color => Boolean(color?.image || color?.available);
const listedColor = color => openableColor(color) || Boolean(color?.photoPlaceholder);
const referenceIndexes = new WeakMap();

function validImage(image) {
  return image && textValue(image.src) && textValue(image.alt) &&
    Number.isSafeInteger(image.width) && image.width > 0 &&
    Number.isSafeInteger(image.height) && image.height > 0;
}

function validVariants(variants, specs) {
  const keys = new Set();
  return Array.isArray(variants) && variants.every(variant => {
    if (!variant || !specs.weights.includes(variant.weight) ||
        (variant.hook !== null && !specs.hooks.includes(variant.hook)) ||
        typeof variant.available !== 'boolean' || !optionalText(variant.commercialCode)) return false;

    const key = JSON.stringify([variant.weight, variant.hook]);
    if (keys.has(key)) return false;
    keys.add(key);
    return true;
  });
}

function validVersions(versions, trebleHooks) {
  if (versions === undefined) return true;
  const ids = new Set();
  return Array.isArray(versions) && versions.length > 0 && versions.every(version => {
    if (!version || !identifier(version.id) || ids.has(version.id) || !textValue(version.name)) return false;
    const hooks = version.trebleHooks;
    if (hooks !== undefined && (!Array.isArray(hooks) || new Set(hooks).size !== hooks.length ||
        !hooks.every(hook => trebleHooks?.includes(hook)))) return false;
    ids.add(version.id);
    return true;
  });
}

function validColorPhotos(image, thumbnail) {
  if (image === null) return thumbnail == null;
  return validImage(image) && (image.temporary === undefined || typeof image.temporary === 'boolean') &&
    (thumbnail == null || validImage(thumbnail));
}

function validVersionOverrides(overrides, specs, versions) {
  if (overrides === undefined) return true;
  const ids = new Set();
  return Array.isArray(overrides) && overrides.every(override => {
    if (!override || ids.has(override.versionId) || !versions?.some(version => version.id === override.versionId)) return false;
    const { variants, image, thumbnail } = override;
    if (variants !== undefined && !validVariants(variants, specs)) return false;
    if ((image !== undefined || thumbnail !== undefined) && !validColorPhotos(image, thumbnail)) return false;
    ids.add(override.versionId);
    return true;
  });
}

function validWeightSpecs(byWeight, weights) {
  if (byWeight === undefined) return true;
  return byWeight && typeof byWeight === 'object' && !Array.isArray(byWeight) &&
    Object.keys(byWeight).length === weights.length && weights.every(weight => {
      const spec = byWeight[weight];
      return spec && textValue(spec.trebleHook) &&
        (spec.blade === undefined || textValue(spec.blade)) &&
        (spec.lengthCm === undefined || measurementValue(spec.lengthCm));
    });
}

function validColors(colors, specs, versions) {
  const ids = new Set();
  return Array.isArray(colors) && colors.some(listedColor) && colors.every(color => {
    if (!color || !identifier(color.id) || ids.has(color.id) ||
        !textValue(color.label) || !optionalText(color.officialNumber) ||
        (color.photoPlaceholder !== undefined && !textValue(color.photoPlaceholder)) ||
        typeof color.available !== 'boolean' || !validVariants(color.variants, specs) ||
        !validColorPhotos(color.image, color.thumbnail) ||
        !validVersionOverrides(color.versionOverrides, specs, versions)) return false;

    ids.add(color.id);
    return true;
  });
}

export async function loadCatalog() {
  const response = await fetch(new URL('../data/produtos.json?v=0.0.30', import.meta.url));
  if (!response.ok) throw new Error(`Não foi possível ler o catálogo (${response.status}).`);
  return catalogFromData(await response.json());
}

export function catalogFromData(data) {
  if (data?.schemaVersion !== 1 || !Array.isArray(data.lines)) throw new Error('Formato de catálogo inválido.');

  const lines = new Map();
  for (const line of data.lines) {
    if (!line || !identifier(line.id) || !textValue(line.name) ||
        lines.has(line.id) || !['available', 'pending'].includes(line.status)) {
      throw new Error('Há uma linha de produtos inválida no catálogo.');
    }

    if (line.status === 'available') {
      const { specs } = line;
      if (!specs || !Array.isArray(specs.weights) || !specs.weights.every(measurementValue) ||
          !specs.weights.length || new Set(specs.weights).size !== specs.weights.length ||
          !Array.isArray(specs.hooks) || !specs.hooks.every(textValue) || new Set(specs.hooks).size !== specs.hooks.length ||
          (specs.trebleHooks !== undefined && (!Array.isArray(specs.trebleHooks) || !specs.trebleHooks.every(textValue) ||
            new Set(specs.trebleHooks).size !== specs.trebleHooks.length)) ||
          (specs.lengthCm !== undefined && !measurementValue(specs.lengthCm)) ||
          (specs.material !== undefined && !textValue(specs.material)) ||
          (specs.blade !== undefined && !textValue(specs.blade)) ||
          !validWeightSpecs(specs.byWeight, specs.weights) ||
          (line.logo !== undefined && !validImage(line.logo)) ||
          (line.bannerLogo !== undefined && !validImage(line.bannerLogo)) ||
          (line.bannerWatermark !== undefined && typeof line.bannerWatermark !== 'boolean') ||
          (line.showcase !== undefined && !validImage(line.showcase)) ||
          (line.materialBadge !== undefined && !validImage(line.materialBadge)) ||
          !validVersions(line.versions, specs.trebleHooks) || !validColors(line.colors, specs, line.versions)) {
        throw new Error(`Os dados da linha ${line.name} são inválidos.`);
      }
    }
    lines.set(line.id, line);
  }
  return lines;
}

export function colorLabel(color) {
  return color.officialNumber ? `Cor ${color.officialNumber}` : color.label;
}

export function soleHook(line) {
  const hooks = line?.specs?.hooks;
  return hooks?.length === 1 ? hooks[0] : null;
}

export function getColor(lines, lineId, colorId) {
  const line = lines.get(lineId);
  const color = line?.status === 'available' ? line.colors.find(item => item.id === colorId) : null;
  return openableColor(color) ? { line, color } : null;
}

export function productForVersion({ line, color }, versionId) {
  const version = line.versions?.find(item => item.id === versionId);
  const override = version && color.versionOverrides?.find(item => item.versionId === version.id);
  const versionPhotos = override?.image !== undefined ? { image: override.image, thumbnail: override.thumbnail } : {};
  const versionColor = override ? { ...color, ...versionPhotos, variants: override.variants ?? color.variants } : color;
  return { line, color: versionColor, version };
}

function hasOfficialPhoto(color) {
  return Boolean(color.image && !color.image.temporary);
}

export function hasPendingPhotos(lines) {
  return [...lines.values()].some(line => {
    if (line.status !== 'available') return false;
    return line.colors.filter(listedColor).some(color => !hasOfficialPhoto(color) ||
      line.versions?.some(version => !hasOfficialPhoto(productForVersion({ line, color }, version.id).color)));
  });
}

function referenceIndex(lines) {
  const cached = referenceIndexes.get(lines);
  if (cached) return cached;

  const selectionsByCode = new Map();
  for (const line of lines.values()) {
    if (line.status !== 'available') continue;
    for (const color of line.colors) {
      for (const version of line.versions ?? [undefined]) {
        const product = productForVersion({ line, color }, version?.id);
        for (const variant of product.color.variants) {
          const details = commercialDetails({ ...product, variant });
          if (!details) continue;
          const key = selectionKey({ lineId: line.id, colorId: color.id, versionId: version?.id,
            weight: variant.weight, hook: variant.hook });
          // Keep colliding codes blocked even if a third selection claims the same code.
          selectionsByCode.set(details.reference, selectionsByCode.has(details.reference) ? null : key);
        }
      }
    }
  }
  const index = new Map();
  for (const [code, key] of selectionsByCode) {
    if (key !== null) index.set(key, code);
  }
  referenceIndexes.set(lines, index);
  return index;
}

export function commercialReferences(lines) {
  return new Map(referenceIndex(lines));
}

export function resolveSelection(lines, selection) {
  const { lineId, colorId, versionId, weight, hook } = selection;
  const baseProduct = getColor(lines, lineId, colorId);
  if (!baseProduct) return { variant: null, reference: null };

  const product = productForVersion(baseProduct, versionId);
  if (product.line.versions ? !product.version : versionId !== undefined) return { variant: null, reference: null };
  const variant = product.color.available && weight !== null
    ? product.color.variants.find(candidate =>
      candidate.available && candidate.weight === weight && candidate.hook === hook)
    : null;
  const weightSpecs = variant && product.line.specs.byWeight?.[variant.weight];
  const reference = variant ? referenceIndex(lines).get(selectionKey(selection)) ?? null : null;
  return { ...product, variant, reference, ...(weightSpecs ? { weightSpecs } : {}) };
}

function renderSpecRows(rows) {
  return `<dl class="line-specs">${rows.filter(([, , value]) => value).map(([symbol, label, value]) =>
    `<div class="line-spec">
      <dt>${icon(symbol)}<span>${label}</span></dt>
      <dd>${escapeHtml(value)}</dd>
    </div>`
  ).join('')}</dl>`;
}

function componentSpecs({ trebleHook, blade, lengthCm }) {
  return [
    ['hook', 'Garateia', trebleHook],
    ['blade', 'Colher', blade],
    ['ruler', 'Comprimento', lengthCm && `≈\u00a0${lengthCm}\u00a0cm`],
  ];
}

function renderSpecs({ specs: { weights, hooks, trebleHooks, blade, lengthCm, material, byWeight }, versions }) {
  if (byWeight) {
    return `<div class="line-configurations">${weights.map(weight =>
      `<div class="line-configuration">
        <h3 class="line-configuration__weight">${icon('weight')}<span>${escapeHtml(weight)}&nbsp;g</span></h3>
        ${renderSpecRows(componentSpecs(byWeight[weight]))}
      </div>`
    ).join('')}</div>`;
  }

  return renderSpecRows([
    ['weight', weights.length === 1 ? 'Peso' : 'Pesos', `${weights.join(' · ')}\u00a0g`],
    ['hook', 'Anzol', hooks.join(' · ')],
    ...componentSpecs({ trebleHook: trebleHooks?.join(' · '), blade, lengthCm }),
    ['layers', 'Material', material],
    ['layers', 'Versões', versions?.map(version => version.name).join(' · ')],
  ]);
}

function canOrderColor(lines, line, color) {
  const references = referenceIndex(lines);
  return (line.versions ?? [undefined]).some(version => {
    const product = productForVersion({ line, color }, version?.id);
    return product.color.variants.some(({ weight, hook }) => references.has(selectionKey({
      lineId: line.id, colorId: color.id, versionId: version?.id, weight, hook,
    })));
  });
}

function productCard(lines, line, color) {
  const label = colorLabel(color);
  const details = `data-product-open data-line-id="${line.id}" data-color-id="${color.id}" aria-haspopup="dialog"`;
  const photo = hasOfficialPhoto(color) ? color.thumbnail ?? color.image : null;
  const canOpen = openableColor(color);
  const statusId = `foto-${line.id}-${color.id}`;
  const media = photo
    ? imageMarkup(photo, { lazy: true })
    : `<span class="product-card__photo-status" id="${statusId}">
        <svg class="icon" aria-hidden="true"><use href="#icon-camera"/></svg>
        <strong>Foto em breve</strong>
        <span>Imagem em preparação</span>
        ${canOrderColor(lines, line, color) ? '<span class="product-card__order-status">Disponível para pedido</span>' : ''}
      </span>`;

  return `<article class="product-card">
    ${canOpen
      ? `<button type="button" class="product-card__image" ${details} aria-label="${photo ? 'Ver foto de' : 'Configurar'} ${escapeHtml(label)}"${photo ? '' : ` aria-describedby="${statusId}"`}>${media}</button>`
      : `<div class="product-card__image">${media}</div>`}
    <div class="product-card__footer">
      <h4 class="product-card__title">${escapeHtml(label)}</h4>
      <button type="button" class="product-card__details" ${canOpen ? details : 'disabled'} aria-label="Adicionar item: ${escapeHtml(label)}">${icon('cart')}<span>Adicionar item</span></button>
    </div>
  </article>`;
}

function lineSection(lines, line) {
  const colors = line.colors.filter(listedColor);
  const count = colors.length;
  const { logo, bannerLogo = logo, materialBadge } = line;
  const pendingColors = !colors.some(openableColor);
  const description = pendingColors
    ? 'As fotos e a identificação das cores serão adicionadas após a confirmação.'
    : colors.some(color => color.image)
      ? 'Selecione uma cor para ver a isca de perto e montar sua solicitação.'
      : 'Selecione uma cor para configurar a isca e montar sua solicitação.';
  return `<section class="catalog-line" id="linha-${line.id}" aria-labelledby="titulo-${line.id}">
    <header class="line-banner">
      ${line.bannerWatermark && bannerLogo ? imageMarkup({ ...bannerLogo, alt: '' }, { lazy: true, className: 'line-banner__watermark' }) : ''}
      <div class="line-banner__identity">
        ${bannerLogo ? imageMarkup(bannerLogo, { lazy: true, className: 'line-banner__logo' }) : ''}
        <h2 class="line-banner__title" id="titulo-${line.id}">${escapeHtml(line.name)}</h2>
        ${materialBadge ? `<span class="line-banner__badge">${imageMarkup(materialBadge, { lazy: true })}</span>` : ''}
      </div>
      <div class="line-banner__specs">${renderSpecs(line)}</div>
    </header>
    <div class="line-colors">
      <header class="line-colors__header">
        <div>
          <h3 class="line-colors__title">Variações de cores</h3>
          <p class="line-colors__description">${description}</p>
        </div>
        <p class="line-colors__count">${count} ${count === 1 ? 'variação' : 'variações'}${pendingColors ? (count === 1 ? ' prevista' : ' previstas') : ''}</p>
      </header>
      <div class="product-grid">${colors.map(color => productCard(lines, line, color)).join('')}</div>
    </div>
    ${line.showcase ? `<figure class="line-photo">
      ${imageMarkup(line.showcase, { lazy: true })}
      <svg class="line-photo__edge" viewBox="0 0 1000 16" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path class="line-photo__edge-fill" d="M0 0H1000V2C875 7 695 13 500 13S125 7 0 2Z"/>
        <path class="line-photo__edge-stroke" d="M0 2C125 7 305 13 500 13S875 7 1000 2" vector-effect="non-scaling-stroke"/>
      </svg>
    </figure>` : ''}
  </section>`;
}

function lineShortcut(line) {
  const identity = validImage(line.logo)
    ? imageMarkup({ ...line.logo, alt: line.name }, { lazy: true, className: 'line-link__logo' })
    : `<span class="line-link__label">${escapeHtml(line.name)}</span>`;

  return line.status === 'available'
    ? `<a class="line-link" href="#linha-${line.id}">${identity}</a>`
    : `<span class="line-link line-link--pending">${identity}<span class="line-link__status">Em breve</span></span>`;
}

export function renderCatalog(lines, navigation, sections) {
  const lineList = [...lines.values()];
  navigation.innerHTML = lineList.map(lineShortcut).join('');
  sections.innerHTML = lineList.filter(line => line.status === 'available').map(line => lineSection(lines, line)).join('');
}
