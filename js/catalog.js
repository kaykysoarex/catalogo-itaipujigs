import { escapeHtml, icon, imageMarkup } from './ui.js?v=0.0.15';

const identifierPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const textValue = value => typeof value === 'string' && value.trim().length > 0;
const identifier = value => typeof value === 'string' && identifierPattern.test(value);
const measurementValue = value => Number.isFinite(value) && value > 0;
const optionalText = value => value === null || textValue(value);
const openableColor = color => Boolean(color?.image || color?.available);
const listedColor = color => openableColor(color) || Boolean(color?.photoPlaceholder);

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
  return validImage(image) && (thumbnail == null || validImage(thumbnail));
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
  const response = await fetch(new URL('../data/produtos.json?v=0.0.21', import.meta.url));
  if (!response.ok) throw new Error(`Não foi possível ler o catálogo (${response.status}).`);

  const data = await response.json();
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

export function resolveSelection(lines, { lineId, colorId, versionId, weight, hook }) {
  const baseProduct = getColor(lines, lineId, colorId);
  if (!baseProduct) return { variant: null };

  const product = productForVersion(baseProduct, versionId);
  if (product.line.versions ? !product.version : versionId !== undefined) return { variant: null };
  const variant = product.color.available && weight !== null
    ? product.color.variants.find(candidate =>
      candidate.available && candidate.weight === weight && candidate.hook === hook)
    : null;
  const weightSpecs = variant && product.line.specs.byWeight?.[variant.weight];
  return { ...product, variant, ...(weightSpecs ? { weightSpecs } : {}) };
}

function renderSpecs({ specs: { weights, hooks, trebleHooks, blade, lengthCm, material, byWeight }, versions }) {
  if (byWeight) {
    const showBlade = weights.some(weight => byWeight[weight].blade !== undefined);
    const showLength = weights.some(weight => byWeight[weight].lengthCm !== undefined);
    const headings = [
      ['weight', 'Gramatura'],
      ['hook', 'Garateia'],
      ...(showBlade ? [['blade', 'Colher']] : []),
      ...(showLength ? [['ruler', 'Comprimento aproximado']] : []),
    ];
    return `<table class="line-weight-specs">
      <thead><tr>${headings.map(([symbol, label]) =>
        `<th scope="col">${showBlade ? `<span class="line-weight-specs__heading">${icon(symbol)}${label}</span>` : label}</th>`
      ).join('')}</tr></thead>
      <tbody>${weights.map(weight => {
        const spec = byWeight[weight];
        return `<tr><th scope="row">${escapeHtml(weight)}&nbsp;g</th>
          <td>${escapeHtml(spec.trebleHook)}</td>
          ${showBlade ? `<td>${escapeHtml(spec.blade ?? '—')}</td>` : ''}
          ${showLength ? `<td>${spec.lengthCm ? `${escapeHtml(spec.lengthCm)}&nbsp;cm` : '—'}</td>` : ''}
        </tr>`;
      }).join('')}</tbody>
    </table>`;
  }
  return `<ul class="line-specs${lengthCm ? ' line-specs--with-length' : ''}${material ? ' line-specs--with-material' : ''}${versions ? ' line-specs--with-versions' : ''}${blade ? ' line-specs--with-blade' : ''}">
    <li class="line-spec">${icon('weight')}<span><strong>${weights.length === 1 ? 'Peso disponível' : 'Pesos disponíveis'}</strong> <span>${escapeHtml(weights.map(weight => `${weight}\u00a0g`).join(' · '))}</span></span></li>
    ${hooks.length ? `<li class="line-spec">${icon('hook')}<span><strong>Anzóis disponíveis</strong> <span>${escapeHtml(hooks.join(' · '))}</span></span></li>` : ''}
    ${trebleHooks?.length ? `<li class="line-spec">${icon('hook')}<span><strong>${trebleHooks.length === 1 ? 'Garateia' : 'Garateias disponíveis'}</strong> <span>${escapeHtml(trebleHooks.join(' · '))}</span></span></li>` : ''}
    ${blade ? `<li class="line-spec">${icon('blade')}<span><strong>Colher</strong> <span>${escapeHtml(blade)}</span></span></li>` : ''}
    ${lengthCm ? `<li class="line-spec line-spec--length">${icon('ruler')}<span><strong>Comprimento aproximado</strong> <span>${escapeHtml(lengthCm)} cm</span></span></li>` : ''}
    ${material ? `<li class="line-spec">${icon('layers')}<span><strong>Material</strong> <span>${escapeHtml(material)}</span></span></li>` : ''}
    ${versions ? `<li class="line-spec">${icon('layers')}<span><strong>Versões</strong> <span>${escapeHtml(versions.map(version => version.name).join(' · '))}</span></span></li>` : ''}
  </ul>`;
}

function productCard(line, color) {
  const label = colorLabel(color);
  const details = `data-product-open data-line-id="${line.id}" data-color-id="${color.id}" aria-haspopup="dialog"`;
  const photo = color.thumbnail ?? color.image;
  const canOpen = openableColor(color);
  const media = photo
    ? imageMarkup(photo, { lazy: true })
    : `<span class="product-card__photo-status">${escapeHtml(color.photoPlaceholder ?? 'Foto em preparação')}</span>`;

  return `<article class="product-card">
    ${canOpen
      ? `<button type="button" class="product-card__image" ${details} aria-label="${photo ? 'Ver foto de' : 'Configurar'} ${escapeHtml(label)}">${media}</button>`
      : `<div class="product-card__image">${media}</div>`}
    <div class="product-card__footer">
      <h4 class="product-card__title">${escapeHtml(label)}</h4>
      <button type="button" class="product-card__details" ${canOpen ? details : 'disabled'} aria-label="Adicionar item: ${escapeHtml(label)}">${icon('cart')}<span>Adicionar item</span></button>
    </div>
  </article>`;
}

function lineSection(line) {
  const colors = line.colors.filter(listedColor);
  const count = colors.length;
  const { logo, bannerLogo = logo, materialBadge } = line;
  const description = colors.some(color => color.image)
    ? 'Selecione uma cor para ver a isca de perto e montar sua solicitação.'
    : 'Selecione uma cor para configurar a isca e montar sua solicitação.';
  return `<section class="catalog-line" id="linha-${line.id}" aria-labelledby="titulo-${line.id}">
    <header class="line-banner${bannerLogo ? '' : ' line-banner--text'}${materialBadge ? ' line-banner--with-badge' : ''}">
      ${bannerLogo ? imageMarkup(bannerLogo, { lazy: true, className: 'line-banner__logo' }) : ''}
      <div class="line-banner__content">
        <h2 class="line-banner__title" id="titulo-${line.id}">${escapeHtml(line.name)}</h2>
        ${renderSpecs(line)}
      </div>
      ${materialBadge ? `<span class="line-banner__badge">${imageMarkup(materialBadge, { lazy: true })}</span>` : ''}
    </header>
    <div class="line-colors">
      <header class="line-colors__header">
        <div>
          <h3 class="line-colors__title">Variações de cores</h3>
          <p class="line-colors__description">${description}</p>
        </div>
        <p class="line-colors__count">${count} ${count === 1 ? 'variação' : 'variações'}</p>
      </header>
      <div class="product-grid">${colors.map(color => productCard(line, color)).join('')}</div>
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
  sections.innerHTML = lineList.filter(line => line.status === 'available').map(lineSection).join('');
}
