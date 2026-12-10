/**
 * Titres équilibrés côté affichage (jamais le texte de la personne) : une espace insécable entre les deux derniers
 * mots, pour qu'un mot ne reste jamais seul sur la dernière ligne. Les titres d'un seul mot ne changent pas.
 */
export function balanceTitle(title: string): string {
  const t = title.trim();
  const i = t.lastIndexOf(' ');
  if (i <= 0) return t;
  // Le dernier « mot » ponctué seul (« ! », « ? ») est déjà collé par l'espace fine des textes ; on lie les deux mots.
  return `${t.slice(0, i)} ${t.slice(i + 1)}`;
}
