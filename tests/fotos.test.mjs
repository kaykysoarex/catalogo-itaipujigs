import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogFromData, hasPendingPhotos, renderCatalog } from '../js/catalog.js';

const photo = { src: 'foto.webp', alt: 'Fotografia da isca', width: 560, height: 420 };

function createCatalog(image, { prefix = 'S', versionOverrides, versions } = {}) {
  return catalogFromData({ schemaVersion: 1, lines: [{
    id: 'croma', name: 'Croma', status: 'available', commercialPrefix: prefix, versions,
    specs: { weights: [8], hooks: [] },
    colors: [{ id: 'cor-01', label: 'Cor 01', officialNumber: '01', image, available: true,
      variants: [{ weight: 8, hook: null, commercialCode: null, available: true }], versionOverrides }],
  }] });
}

function cards(lines) {
  const sections = {};
  renderCatalog(lines, {}, sections);
  return sections.innerHTML;
}

test('calcula o aviso e o placeholder a partir das fotos oficiais, ausentes ou temporárias', () => {
  for (const image of [null, { ...photo, temporary: true }]) {
    const catalog = createCatalog(image);
    assert.equal(hasPendingPhotos(catalog), true);
    const placeholder = cards(catalog);
    for (const label of ['Foto em breve', 'Imagem em preparação', 'Disponível para pedido', 'Cor 01']) {
      assert(placeholder.includes(label));
    }
    assert(!placeholder.includes('src="foto.webp"'));
  }
  const complete = createCatalog(photo);
  assert.equal(hasPendingPhotos(complete), false);
  assert.match(cards(complete), /src="foto\.webp"/);
  assert.doesNotMatch(cards(complete), /product-card__photo-status/);
});

test('considera a fotografia da versão e só anuncia disponibilidade com referência válida', () => {
  const versions = [{ id: 'itaipu', name: 'Itaipu', commercialPrefix: 'A' }];
  const catalog = createCatalog(photo, { versions, versionOverrides: [{ versionId: 'itaipu', image: null }] });
  assert.equal(hasPendingPhotos(catalog), true);
  assert.doesNotMatch(cards(createCatalog(null, { prefix: null })), /Disponível para pedido/);
  assert.match(cards(createCatalog(null, { versions })), /Disponível para pedido/);
});
