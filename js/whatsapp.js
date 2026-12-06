import { commercialDetails } from './references.js?v=0.0.27';
import { isQuantity, selectionKey } from './storage.js?v=0.0.12';

const divider = '─────────────────────';
const invalidOrder = 'Confira os itens pendentes. Cada item precisa ter uma quantidade válida e uma referência comercial confirmada.';

export function whatsappContact(number, verified) {
  return verified === true && typeof number === 'string' && /^[1-9][0-9]{7,14}$/.test(number)
    ? `https://wa.me/${number}` : null;
}

export function prepareWhatsApp(entries, number, verified) {
  if (!entries.length) return { url: null, message: null, reason: '' };

  const rowsByReference = new Map();
  let total = 0;
  for (const entry of entries) {
    const { item, line, color, version, variant, reference } = entry;
    const details = commercialDetails(entry);
    if (!details || reference !== details.reference || item?.lineId !== line.id ||
        item.colorId !== color.id || item.versionId !== version?.id ||
        item.weight !== variant.weight || item.hook !== variant.hook ||
        !isQuantity(item.quantity) || !isQuantity(total + item.quantity)) {
      return { url: null, message: null, reason: invalidOrder };
    }

    const key = selectionKey(item);
    const row = rowsByReference.get(reference);
    if (row && row.key !== key) return { url: null, message: null, reason: invalidOrder };
    if (row) row.quantity += item.quantity;
    else rowsByReference.set(reference, { ...details, key, quantity: item.quantity });
    total += item.quantity;
  }

  const rows = [...rowsByReference.values()].map(({ quantity, reference, name, weight, colorNumber }) =>
    [quantity, reference, name, `${weight}g`, `Cor ${colorNumber}`].join(' | '));
  const message = ['🎣 *Pedido Itaipu Jigs*', divider, ...rows, divider, `*Total: ${total} unidades*`].join('\n');
  const recipient = whatsappContact(number, verified);
  return {
    url: recipient ? `${recipient}?text=${encodeURIComponent(message)}` : null,
    message,
    reason: recipient ? '' : 'O WhatsApp da loja aguarda validação. Você pode copiar o pedido.',
  };
}
