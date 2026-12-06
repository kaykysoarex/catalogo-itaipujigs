import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { catalogFromData, commercialReferences, getColor, resolveSelection } from '../js/catalog.js';
import { config } from '../js/config.js';
import { generateReference } from '../js/references.js';
import { loadDraft, saveDraft } from '../js/storage.js';
import { prepareWhatsApp, whatsappContact } from '../js/whatsapp.js';

const data = JSON.parse(await readFile(new URL('../data/produtos.json', import.meta.url), 'utf8'));
const catalog = catalogFromData(data);
const manifest = await readFile(new URL('../codigos-comerciais.txt', import.meta.url), 'utf8');
const { whatsappNumber } = config;
const micro = { lineId: 'perola', colorId: 'foto-03', weight: 8, hook: 'MICRO 5/0', quantity: 10 };
const croma = { lineId: 'croma', colorId: 'cor-05', weight: 12, hook: '5/0', quantity: 15 };
const vyper = { lineId: 'vyper', colorId: 'cor-04', weight: 15, hook: null, quantity: 20 };
const apelacao = { lineId: 'apelacao', colorId: 'cor-01', versionId: 'itaipu', weight: 8, hook: '5/0', quantity: 1 };
const cometinha = { lineId: 'cometinha-90', colorId: 'cor-35', weight: 14, hook: null, quantity: 1 };
const chavantes = { ...apelacao, versionId: 'chavantes', weight: 10, quantity: 5 };
const obsolete = [
  { lineId: 'vyper', colorId: 'cor-25', weight: 12, hook: null, quantity: 7 },
  { lineId: 'fury', colorId: 'cor-25', weight: 7, hook: null, quantity: 9 },
];
const entry = (item, lines = catalog) => ({ item, ...resolveSelection(lines, item) });

test('gera dois dígitos por campo e rejeita gramaturas, prefixos e cores inválidas', () => {
  assert.equal(generateReference('F', 8, '1'), 'F0801');
  assert.equal(generateReference('U', 7, '01'), 'U0701');
  assert.equal(generateReference('A', 20, '55'), 'A2055');
  for (const args of [[null, 8, '01'], ['ZQ', 8, '01'], ['f', 8, '01'], ['F ', 8, '01'],
    ['F', '8', '01'], ['F', 8.5, '01'], ['F', 0, '01'], ['F', -8, '01'], ['F', 100, '01'],
    ['F', 8, 1], ['F', 8, null], ['F', 8, '01\n'], ['F', 8, ' 01'], ['F', 8, '001']]) {
    assert.equal(generateReference(...args), null);
  }
});

test('reproduz todo o manifesto e resolve cada cor e gramatura pelo cadastro', () => {
  const references = commercialReferences(catalog);
  const expected = manifest.trimEnd().split(/\r?\n/);
  assert.equal(expected.length, 392);
  assert(expected.every(code => /^[A-Z][0-9]{4}$/.test(code)));
  assert.equal(new Set(expected).size, 392);
  assert.deepEqual([...references.values()].sort(), expected.sort());

  const counts = new Map();
  for (const [key, reference] of references) {
    const [lineId, colorId, versionId, weight, hook] = JSON.parse(key);
    const item = { lineId, colorId, ...(versionId === null ? {} : { versionId }), weight, hook };
    const resolved = resolveSelection(catalog, item);
    assert.equal(resolved.reference, reference);
    assert.equal(resolved.color.available && resolved.variant.available, true);
    const group = resolved.version?.commercialPrefix ?? resolved.line.commercialPrefix;
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  assert.deepEqual(Object.fromEntries(counts), { F: 48, B: 48, P: 48, A: 72, Z: 72, S: 32, V: 12, U: 36, T: 24 });
  assert.equal(entry({ ...micro, weight: 6 }).reference, 'F0601');
  assert.equal(entry({ ...micro, weight: 12 }).reference, 'F1201');
  assert.equal(entry({ lineId: 'foguetinho', colorId: 'cor-25', weight: 8, hook: '5/0' }).reference, 'B0825');
  assert.equal(entry(apelacao).reference, 'A0801');
  assert.equal(entry(chavantes).reference, 'Z1001');
  assert.equal(entry(cometinha).reference, 'V1435');
  assert.equal(entry({ lineId: 'peninha', colorId: 'cor-01', weight: 8, hook: '5/0' }).reference, 'P0801');
});

test('confere as cores oficiais e a disponibilidade comercial das fotografias pendentes', () => {
  const shared = ['01', '02', '04', '06', '07', '10', '23', '28', '29', '30', '35', '60'];
  for (const [lineId, colors, missing] of [
    ['croma', ['01', '02', '05', '06', '07', '08', '22', '23'], ['06', '08', '22']],
    ['fury', shared, ['23', '30', '35']],
    ['vyper', shared, ['02', '06', '10', '23', '29', '30', '35', '60']],
  ]) {
    const line = catalog.get(lineId);
    assert.deepEqual(line.colors.map(color => color.officialNumber).sort(), colors);
    assert.deepEqual(line.colors.filter(color => !color.image).map(color => color.officialNumber).sort(), missing);
    for (const color of line.colors) {
      assert.equal(color.available, true);
      assert.deepEqual(color.variants.map(variant => variant.weight).sort((a, b) => a - b), line.specs.weights);
      assert(color.variants.every(variant => variant.available && variant.hook === (lineId === 'croma' ? '5/0' : null)));
      if (missing.includes(color.officialNumber)) {
        assert.equal(color.image, null);
        assert.equal(color.thumbnail, undefined);
        assert.equal(color.photoPlaceholder, 'Foto em breve');
      }
    }
  }
});

test('bloqueia referências colidentes em todas as combinações e preserva as demais', () => {
  const modifiedData = structuredClone(data);
  const line = modifiedData.lines.find(model => model.id === micro.lineId);
  for (const id of ['outra-linha', 'terceira-linha']) modifiedData.lines.push({ ...structuredClone(line), id });
  const modified = catalogFromData(modifiedData);
  assert.equal(commercialReferences(modified).size, 392 - 48);
  for (const lineId of [micro.lineId, 'outra-linha', 'terceira-linha']) {
    assert.equal(entry({ ...micro, lineId }, modified).reference, null);
  }
  assert.equal(entry(croma, modified).reference, 'S1205');
});

test('trata colisões entre anzóis da mesma cor, confirma disponibilidade e confere código legado', () => {
  const modifiedData = structuredClone(data);
  const line = modifiedData.lines.find(model => model.id === micro.lineId);
  const color = line.colors.find(color => color.id === micro.colorId);
  const variant = weight => color.variants.find(option => option.weight === weight);
  color.variants.push({ ...variant(8), hook: null });
  variant(10).available = false;
  variant(12).commercialCode = 'F1202';
  const modified = catalogFromData(modifiedData);
  assert.equal(entry(micro, modified).reference, null);
  assert.equal(entry({ ...micro, hook: null }, modified).reference, null);
  assert.equal(entry({ ...micro, weight: 10 }, modified).reference, null);
  assert.equal(entry({ ...micro, weight: 12 }, modified).reference, null);
  assert.equal(entry({ ...micro, weight: 6 }, modified).reference, 'F0601');
});

test('gera a mensagem exata para Excel, com quantidade somada e URL codificada', () => {
  const expected = [
    '🎣 *Pedido Itaipu Jigs*',
    '─────────────────────',
    '10 | F0801 | Micro Pérola | 8g | Cor 01',
    '15 | S1205 | Croma | 12g | Cor 05',
    '20 | T1504 | Vyper | 15g | Cor 04',
    '─────────────────────',
    '*Total: 45 unidades*',
  ].join('\n');
  const entries = [entry({ ...micro, quantity: 5 }), entry(croma), entry({ ...micro, quantity: 5 }), entry(vyper)];
  const order = prepareWhatsApp(entries, whatsappNumber, true);
  assert.equal(order.message, expected);
  assert.equal(order.url, `https://wa.me/554591290995?text=${encodeURIComponent(expected)}`);
  assert.equal(new URL(order.url).searchParams.get('text'), expected);
  for (const row of order.message.split('\n').slice(2, -2)) {
    const cells = row.split('|').map(cell => cell.trim());
    assert.equal(cells.length, 5);
    assert.match(cells[0], /^[0-9]+$/);
    assert.match(cells[1], /^[A-Z][0-9]{4}$/);
  }
  assert.match(prepareWhatsApp([entry(apelacao)], whatsappNumber, true).message, /1 \| A0801 \| Apelação Itaipu \| 8g \| Cor 01/);
  assert.equal(whatsappContact(whatsappNumber, true), 'https://wa.me/554591290995');
  assert.equal(whatsappContact('+55 45 9129-0995', true), null);
  const unverified = prepareWhatsApp(entries, whatsappNumber, false);
  assert.equal(unverified.url, null);
  assert.equal(unverified.message, expected);
});

test('impede a finalização de um pedido vazio ou com qualquer dado comercial inválido', () => {
  const ready = entry(micro);
  const badEntries = [
    entry({ ...cometinha, weight: 12 }),
    entry({ ...apelacao, versionId: 'inexistente' }),
    ...obsolete.map(item => entry(item)),
    entry({ ...micro, weight: 9 }),
    entry({ ...micro, colorId: 'inexistente' }),
    entry({ ...micro, hook: '7/0' }),
    ...[0, -1, 1.5, NaN, '2', Number.MAX_SAFE_INTEGER].map(quantity => entry({ ...micro, quantity })),
    { ...ready, reference: 'F0802' },
    { ...ready, color: { ...ready.color, available: false } },
    { ...ready, variant: { ...ready.variant, available: false } },
    { ...ready, line: { ...ready.line, name: 'Micro | Pérola' } },
    { ...ready, line: { ...ready.line, name: 'Micro\nPérola' } },
    { ...ready, item: { ...micro, colorId: 'outro' }, color: { ...ready.color, id: 'outro' } },
  ];
  assert.equal(prepareWhatsApp([], whatsappNumber, true).url, null);
  for (const bad of badEntries) {
    const order = prepareWhatsApp([ready, bad], whatsappNumber, true);
    assert.equal(order.url, null);
    assert.equal(order.message, null);
    assert(order.reason);
  }
});

test('libera as 12 combinações da Cometinha e finaliza um pedido com V e A', () => {
  const references = [...commercialReferences(catalog).values()].filter(code => code.startsWith('V'));
  assert.deepEqual(references.sort(), [
    'V1401', 'V1402', 'V1404', 'V1406', 'V1407', 'V1410',
    'V1423', 'V1428', 'V1429', 'V1430', 'V1435', 'V1460',
  ]);
  const color01 = { ...cometinha, colorId: 'cor-01', quantity: 5 };
  const itaipu = { ...apelacao, weight: 10, quantity: 15 };
  const order = prepareWhatsApp([entry(color01), entry(color01), entry(itaipu)], whatsappNumber, config.whatsappVerified);
  const url = new URL(order.url);
  assert.equal(url.origin + url.pathname, 'https://wa.me/554591290995');
  assert.equal(url.searchParams.get('text'), [
    '🎣 *Pedido Itaipu Jigs*',
    '─────────────────────',
    '10 | V1401 | Cometinha 90 | 14g | Cor 01',
    '15 | A1001 | Apelação Itaipu | 10g | Cor 01',
    '─────────────────────',
    '*Total: 25 unidades*',
  ].join('\n'));

  assert.equal(entry(itaipu).reference, 'A1001');
  assert.equal(entry(chavantes).reference, 'Z1001');
});

test('reproduz o pedido de exemplo da versão com S, T, U e Z', () => {
  const entries = [
    entry({ ...croma, colorId: 'cor-06', weight: 8, quantity: 10 }),
    entry({ ...vyper, colorId: 'cor-35', weight: 12, quantity: 15 }),
    entry({ lineId: 'fury', colorId: 'cor-30', weight: 7, hook: null, quantity: 20 }),
    entry(chavantes),
  ];
  const order = prepareWhatsApp(entries, whatsappNumber, config.whatsappVerified);
  const expected = [
    '🎣 *Pedido Itaipu Jigs*',
    '─────────────────────',
    '10 | S0806 | Croma | 8g | Cor 06',
    '15 | T1235 | Vyper | 12g | Cor 35',
    '20 | U0730 | Fury | 7g | Cor 30',
    '5 | Z1001 | Apelação Chavantes | 10g | Cor 01',
    '─────────────────────',
    '*Total: 50 unidades*',
  ].join('\n');
  assert.equal(order.message, expected);
  assert.equal(order.url, `https://wa.me/554591290995?text=${encodeURIComponent(expected)}`);
});

test('gera pedido com 392 referências e revalida a Cor 25 ao recuperar rascunhos antigos', t => {
  const items = [...commercialReferences(catalog).keys()].map(key => {
    const [lineId, colorId, versionId, weight, hook] = JSON.parse(key);
    return { lineId, colorId, ...(versionId && { versionId }), weight, hook, quantity: 2 };
  });
  const order = prepareWhatsApp(items.map(item => entry(item)), whatsappNumber, true);
  assert.equal(new URL(order.url).searchParams.get('text'), order.message);
  assert.equal(order.message.split('\n').length, 396);
  assert(order.message.endsWith('*Total: 784 unidades*'));

  const stored = new Map();
  const legacy = [{ ...micro, commercialCode: 'antigo' }, { ...micro, quantity: 5 },
    { ...cometinha, commercialCode: null }, { ...chavantes, commercialCode: null }, ...obsolete, { ...croma, quantity: 0 }];
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value) },
  });
  t.after(() => { delete globalThis.localStorage; });
  assert(saveDraft(config.storageKey, legacy));
  const draft = loadDraft(config.storageKey, item => getColor(catalog, item.lineId, item.colorId)?.color.available === true);
  assert.deepEqual(draft, { items: [{ ...micro, quantity: 15 }, cometinha, chavantes], persistent: true });
  const restored = prepareWhatsApp(draft.items.map(item => entry(item)), whatsappNumber, true);
  assert.match(restored.message, /15 \| F0801/);
  assert.match(restored.message, /1 \| V1435/);
  assert.match(restored.message, /5 \| Z1001/);
});
