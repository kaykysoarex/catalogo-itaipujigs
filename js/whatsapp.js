function validNumber(number) {
  return typeof number === 'string' && /^[1-9][0-9]{7,14}$/.test(number);
}

export function whatsappContact(number) {
  return validNumber(number) ? `https://wa.me/${number}` : null;
}

export function messageForQuote(entries) {
  const totalsByCode = new Map();
  let total = 0;

  const details = entries.map(({ item, line, color, variant }) => {
    total += item.quantity;
    const code = variant.commercialCode;
    totalsByCode.set(code, (totalsByCode.get(code) ?? 0) + item.quantity);

    return [
      `Modelo: ${line.name}`,
      `Cor: ${color.officialNumber}`,
      `Gramatura: ${variant.weight} g`,
      ...(variant.hook === null ? [] : [`Anzol: ${variant.hook}`]),
      `Quantidade: ${item.quantity} ${item.quantity === 1 ? 'unidade' : 'unidades'}`,
    ].join('\n');
  });

  return [
    'SOLICITAÇÃO DE ORÇAMENTO — ITAIPU JIGS',
    'Olá! Gostaria de solicitar um orçamento dos seguintes produtos:',
    ...details,
    `Resumo da solicitação:\nTotal de iscas: ${total} ${total === 1 ? 'unidade' : 'unidades'}.`,
    `Referências comerciais para orçamento:\n${[...totalsByCode].map(([code, quantity]) => `${code} — ${quantity}`).join('\n')}`,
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
