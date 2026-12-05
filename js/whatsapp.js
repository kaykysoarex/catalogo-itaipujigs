function validNumber(number) {
  return typeof number === 'string' && /^[1-9][0-9]{7,14}$/.test(number);
}

export function whatsappContact(number) {
  return validNumber(number) ? `https://wa.me/${number}` : null;
}

export function messageForQuote(entries) {
  const totalsByCode = new Map();
  let total = 0;

  const details = entries.map(({ item, line, color, version, variant, weightSpecs }) => {
    total += item.quantity;
    const code = variant.commercialCode;
    const key = JSON.stringify([code, version?.id]);
    const reference = totalsByCode.get(key) ?? { code, version, quantity: 0 };
    reference.quantity += item.quantity;
    totalsByCode.set(key, reference);

    return [
      `Modelo: ${line.name}`,
      ...(version ? [`Versão: ${version.name}`] : []),
      `Cor: ${color.officialNumber}`,
      `Gramatura: ${variant.weight} g`,
      ...(variant.hook === null ? [] : [`Anzol: ${variant.hook}`]),
      ...(weightSpecs ? [`Garateia: ${weightSpecs.trebleHook}`] : []),
      ...(weightSpecs?.blade ? [`Colher: ${weightSpecs.blade}`] : []),
      ...(weightSpecs?.lengthCm ? [`Comprimento aproximado: ${weightSpecs.lengthCm} cm`] : []),
      `Quantidade: ${item.quantity} ${item.quantity === 1 ? 'unidade' : 'unidades'}`,
    ].join('\n');
  });
  const references = [...totalsByCode.values()].map(({ code, version, quantity }) =>
    `${code}${version ? ` (${version.name})` : ''} — ${quantity}`);

  return [
    'SOLICITAÇÃO DE ORÇAMENTO — ITAIPU JIGS',
    'Olá! Gostaria de solicitar um orçamento dos seguintes produtos:',
    ...details,
    `Resumo da solicitação:\nTotal de iscas: ${total} ${total === 1 ? 'unidade' : 'unidades'}.`,
    `Referências comerciais para orçamento:\n${references.join('\n')}`,
    'Solicitação gerada pelo catálogo digital ITAIPU JIGS.',
  ].join('\n\n');
}

export function prepareWhatsApp(entries, number) {
  if (!entries.length) return { url: null, reason: '' };

  const recipient = whatsappContact(number);
  const incomplete = entries.some(entry => !entry.color?.officialNumber || !entry.variant?.commercialCode);

  if (!recipient && incomplete) {
    return { url: null, reason: 'O envio estará disponível após a confirmação do WhatsApp e das referências comerciais.' };
  }
  if (!recipient) return { url: null, reason: 'O WhatsApp oficial aguarda confirmação.' };
  if (incomplete) {
    return { url: null, reason: 'Confira os itens pendentes. Todas as variações precisam ter referências comerciais confirmadas.' };
  }
  return { url: `${recipient}?text=${encodeURIComponent(messageForQuote(entries))}`, reason: '' };
}
