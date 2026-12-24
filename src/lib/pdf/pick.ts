// Os sorteados que continuam no ar, completados com outros até dar o número prometido.
// A ordem dos substitutos é a dos ids: todo comprador recebe os mesmos.
export function pickEdition(fixed: string[], eligible: string[], size: number) {
  const ok = new Set(eligible);
  const kept = fixed.filter((id) => ok.has(id));
  const used = new Set(kept);
  return [...kept, ...[...ok].filter((id) => !used.has(id)).sort()].slice(0, size);
}
