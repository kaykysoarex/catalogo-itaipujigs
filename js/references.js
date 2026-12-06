const invalidOrderField = /[|\r\n\v\f\u0085\u2028\u2029]/u;

export function generateReference(prefix, weight, colorNumber) {
  if (typeof prefix !== 'string' || !/^[A-Z]$/.test(prefix) ||
      !Number.isInteger(weight) || weight < 1 || weight > 99 ||
      typeof colorNumber !== 'string' || !/^[0-9]{1,2}$/.test(colorNumber)) return null;
  return `${prefix}${String(weight).padStart(2, '0')}${colorNumber.padStart(2, '0')}`;
}

function safeName(name) {
  return typeof name === 'string' && name.trim().length > 0 && !invalidOrderField.test(name);
}

export function commercialDetails({ line, color, version, variant }) {
  if (line?.status !== 'available' || !color?.available || !variant?.available ||
      !line.specs.weights.includes(variant.weight) || !safeName(line.name)) return null;
  if (line.versions ? !version || !safeName(version.name) : version !== undefined) return null;

  const prefix = line.versions ? version.commercialPrefix : line.commercialPrefix;
  const reference = generateReference(prefix, variant.weight, color.officialNumber);
  if (!reference || (variant.commercialCode != null && variant.commercialCode !== reference)) return null;

  return {
    reference,
    name: version ? `${line.name.trim()} ${version.name.trim()}` : line.name.trim(),
    weight: variant.weight,
    colorNumber: color.officialNumber.padStart(2, '0'),
  };
}
