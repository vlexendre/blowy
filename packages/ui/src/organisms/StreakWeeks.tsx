import { View } from 'react-native';

import { Glyph } from '../atoms/Glyph';
import { Text } from '../atoms/Text';
import { color, extra, themed } from '../theme';

/** Un jour de la feuille Série : fait, manqué, aujourd'hui, à venir, avant l'inscription. */
/** `none` : jour d'avant l'inscription (pastille neutre, ni faite ni manquée). */
export type StreakDayState = 'done' | 'missed' | 'today' | 'todayDone' | 'future' | 'none';

export interface StreakWeeksProps {
  /** Les semaines, la plus ancienne d'abord (« Il y a deux semaines », « Semaine dernière », « Cette semaine »). */
  weeks: readonly { key: string; label: string; days: readonly StreakDayState[] }[];
  /** Initiales des jours, sous la dernière semaine (« L M M J V S D »). */
  dayLetters: readonly string[];
  /** Libellés lus par VoiceOver pour chaque état. */
  stateA11y: Record<StreakDayState, string>;
  /** Noms complets des jours, lus par VoiceOver (« lundi »…). */
  dayNames?: readonly string[];
}

/**
 * Feuille Série (passe « chaleur ») : une rangée de 7 disques par semaine. Fait : disque d'encre et coche ; manqué :
 * cercle pointillé ; aujourd'hui : anneau d'accent ; à venir : surface. Une forme par état, lisible sans la couleur.
 */
export function StreakWeeks({ weeks, dayLetters, stateA11y, dayNames }: StreakWeeksProps) {
  return (
    <View style={styles.root}>
      {weeks.map((w, wi) => (
        <View key={w.key} style={styles.week} accessible accessibilityLabel={`${w.label} : ${w.days.map((d, i) => `${dayNames?.[i] ?? dayLetters[i] ?? ''} ${stateA11y[d]}`).join(', ')}`}>
          <Text variant="bodyBold" size={14} muted>
            {w.label}
          </Text>
          {wi === weeks.length - 1 ? (
            <View style={styles.row}>
              {dayLetters.map((l, i) => (
                <Text key={i} size={13} muted center style={styles.letter}>
                  {l}
                </Text>
              ))}
            </View>
          ) : null}
          <View style={styles.row}>
            {w.days.map((d, i) => (
              <View key={i} style={[styles.disc, d === 'done' || d === 'todayDone' ? styles.done : d === 'missed' ? styles.missed : d === 'today' ? styles.today : d === 'none' ? styles.none : styles.future]}>
                {d === 'done' || d === 'todayDone' ? <Glyph name="check" size={14} color={color.dark} /> : null}
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const DISC = 32;
const styles = themed(() => ({
  root: { gap: 14 },
  week: { gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  letter: { width: DISC },
  disc: { width: DISC, height: DISC, borderRadius: DISC / 2, alignItems: 'center', justifyContent: 'center' },
  done: { backgroundColor: color.accent },
  missed: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: extra.trait },
  today: { borderWidth: 3, borderColor: color.link },
  future: { borderWidth: 1.5, borderColor: extra.trait },
  // Neutre : un petit point plein sur la surface (ni coche, ni pointillé, ni anneau).
  none: { backgroundColor: color.card },
}));
