import { kit } from '@blowy/tokens';
import { View } from 'react-native';

import type { VerreName } from '../assets/verre';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { Verre } from '../atoms/Verre';
import { CtaButton, NightCard } from '../molecules/NightKit';

export interface HabitNightCardProps {
  icon: VerreName;
  title: string;
  subtitle: string;
  /** « Valider » (jaune) ; `done` : la pastille « Fait » à la place. */
  action?: { label: string; onPress: () => void; loading?: boolean } | null;
  doneLabel?: string | null;
  /** Les sept derniers jours (tenue ou non), du plus ancien à aujourd'hui. */
  last7?: readonly boolean[] | null;
  last7Label?: string;
  /** Toucher l'habitude ouvre son réglage (rythme, arrêter). */
  onOpen?: () => void;
  openLabel?: string;
}

/**
 * Une habitude (W-B6) : objet de verre de 52 pt, nom (16 gras), fréquence, « Valider » ou « Fait », et les sept
 * pastilles des derniers jours (22 pt, jaunes quand tenue).
 */
export function HabitNightCard({ icon, title, subtitle, action, doneLabel, last7, last7Label, onOpen, openLabel }: HabitNightCardProps) {
  return (
    <NightCard padding={14} paddingLeft={10} gap={10}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}>
        <Pressable onPress={onOpen} disabled={!onOpen} scaleTo={1} dimTo={0.7} accessibilityLabel={openLabel ?? title} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Verre name={icon} size={52} />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Typo size={16} weight={700}>
              {title}
            </Typo>
            <Typo size={13} color={kit.texte2}>
              {subtitle}
            </Typo>
          </View>
        </Pressable>
        {doneLabel ? (
          <View style={{ height: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: kit.surface, justifyContent: 'center' }}>
            <Typo size={14} weight={700} color={kit.texte2}>
              {doneLabel}
            </Typo>
          </View>
        ) : action ? (
          <CtaButton label={action.label} onPress={action.onPress} loading={action.loading} tone="small" />
        ) : null}
      </View>
      {last7 ? (
        <View accessible accessibilityRole="image" accessibilityLabel={last7Label} style={{ flexDirection: 'row', gap: 8, paddingLeft: 64 }}>
          {last7.map((on, i) => (
            <View key={i} style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: on ? kit.jaune : kit.surface }} />
          ))}
        </View>
      ) : null}
    </NightCard>
  );
}

export interface TogetherNightCardProps {
  icon: VerreName;
  title: string;
  subtitle: string;
  actionLabel: string;
  onAction: () => void;
  loading?: boolean;
}

/** « 3 personnes près de toi tiennent aussi Sport » (W-B6) : carte en pointillés, la main de verre, « Proposer ». */
export function TogetherNightCard({ icon, title, subtitle, actionLabel, onAction, loading }: TogetherNightCardProps) {
  return (
    <NightCard padding={14} paddingLeft={10} dashed>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}>
        <Verre name={icon} size={52} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Typo size={16} weight={700}>
            {title}
          </Typo>
          <Typo size={13} color={kit.texte2}>
            {subtitle}
          </Typo>
        </View>
        <CtaButton label={actionLabel} onPress={onAction} loading={loading} tone="smallOutline" />
      </View>
    </NightCard>
  );
}
