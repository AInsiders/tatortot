export const variantCount = 1024;

// Five independent four-step settings give each family 1,024 variants.
export function variantAxes(value = 0) {
  return [value & 3, (value >> 2) & 3, (value >> 4) & 3, (value >> 6) & 3, (value >> 8) & 3];
}
