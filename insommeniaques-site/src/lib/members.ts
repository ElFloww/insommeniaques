type U = { passwordHash: string | null; tokens: { expiresAt: Date }[] };
/** État du compte, tel qu'affiché dans l'annuaire. */
export function access(u: U): [label: string, tag: string] {
  if (u.passwordHash) return ["Compte actif", "tag--ok"];
  if (u.tokens.some((t) => t.expiresAt > new Date())) return ["Invitation envoyée", "tag--wait"];
  return ["Pas de compte", "tag--grey"];
}
