import { kit } from '@blowy/tokens';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Typo } from '../atoms/Typo';
import { CtaButton, NightCard } from '../molecules/NightKit';

export interface TodayCardProps {
  title: string;
  line?: string | null;
  actionLabel?: string;
  onAction?: () => void;
  /** À droite, à la place du bouton (« Séance faite »). */
  right?: ReactNode;
  accessibilityHint?: string;
}

/** Carte « 3 questions du jour » de W-Accueil : titre de 17 pt, une ligne, « Répondre » (48 pt) à droite. */
export function TodayCard({ title, line, actionLabel, onAction, right, accessibilityHint }: TodayCardProps) {
  return (
    <NightCard padding={14} paddingLeft={18} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Typo size={17} weight="display" leading={1.2}>
          {title}
        </Typo>
        {line ? (
          <Typo size={13} color={kit.texte2}>
            {line}
          </Typo>
        ) : null}
      </View>
      {actionLabel && onAction ? <CtaButton label={actionLabel} onPress={onAction} tone="small" height={48} size={16} accessibilityHint={accessibilityHint} style={{ paddingHorizontal: 20 }} /> : right}
    </NightCard>
  );
}
