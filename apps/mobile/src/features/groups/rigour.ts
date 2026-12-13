/**
 * Rigueur (spéc. §25) mise en mots pour les jauges.
 * Les nombres viennent du serveur (`RigourZ`) ; sans valeur (moins de 7 jours dus), « Trop tôt », jamais de chiffre.
 */
import type { Rigour } from '@blowy/contract';

import { groupes } from '@/locales/groupes';
import { ui } from '@/locales/ui';

const t = groupes.rigour;

export function rigourView(r: Rigour): { value: number | null; label: string; valueLabel: string; accessibilityLabel: string } {
  const valueLabel = r.value === null ? t.tooEarly : ui.percent(r.value);
  return {
    value: r.value,
    label: t.label,
    valueLabel,
    accessibilityLabel: r.value === null ? ui.labelValue(t.label, t.tooEarlyLong) : t.a11y(valueLabel, r.dueDays),
  };
}
