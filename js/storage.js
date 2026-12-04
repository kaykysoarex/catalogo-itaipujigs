export function isQuantity(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isStoredItem(item) {
  return item && typeof item.lineId === 'string' && item.lineId.trim() !== '' &&
    typeof item.colorId === 'string' && item.colorId.trim() !== '' &&
    (item.versionId === undefined || (typeof item.versionId === 'string' && item.versionId.trim() !== '')) &&
    (item.weight === null || (Number.isFinite(item.weight) && item.weight > 0)) &&
    (item.hook === null || (typeof item.hook === 'string' && item.hook.trim() !== '')) &&
    isQuantity(item.quantity);
}

export function selectionKey({ lineId, colorId, versionId, weight, hook }) {
  return JSON.stringify([lineId, colorId, versionId ?? null, weight, hook]);
}

export function loadDraft(key, acceptsItem = () => true) {
  let stored;
  try {
    stored = JSON.parse(localStorage.getItem(key));
  } catch (error) {
    return { items: [], persistent: error instanceof SyntaxError };
  }
  if (!Array.isArray(stored)) return { items: [], persistent: true };

  const itemsBySelection = new Map();
  let total = 0;
  for (const item of stored) {
    if (!isStoredItem(item) || !acceptsItem(item) || !isQuantity(total + item.quantity)) continue;

    const { lineId, colorId, versionId, weight, hook, quantity } = item;
    const identifier = selectionKey(item);
    const existing = itemsBySelection.get(identifier);
    if (existing) existing.quantity += quantity;
    else itemsBySelection.set(identifier, { lineId, colorId, ...(versionId ? { versionId } : {}), weight, hook, quantity });
    total += quantity;
  }

  return { items: [...itemsBySelection.values()], persistent: true };
}

export function saveDraft(key, items) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}
