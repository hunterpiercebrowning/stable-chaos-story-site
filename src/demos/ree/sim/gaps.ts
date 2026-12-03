/**
 * Spec gaps: a value the UI needs that the spec does not supply renders as a
 * dash and logs `[SPEC-GAP] <field>` once per field, never a plausible figure.
 */
const warned = new Set<string>();

export function specGap(field: string): null {
  if (!warned.has(field)) {
    warned.add(field);
    console.warn(`[SPEC-GAP] ${field}`);
  }
  return null;
}
