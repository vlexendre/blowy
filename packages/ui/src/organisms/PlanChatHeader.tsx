import { View } from 'react-native';

import { Glyph } from '../atoms/Glyph';
import { IconButton } from '../atoms/IconButton';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { SeatFaces, type SeatFace } from '../molecules/SeatFaces';
import { color, themed } from '../theme';

export interface PlanChatHeaderProps {
  title: string;
  /** « Ce soir · 20 h · Le Petit Zinc ». */
  info: string;
  /** « Ce chat s’efface demain à midi. » */
  erases?: string | null;
  seats: readonly SeatFace[];
  seatsA11y: string;
  onBack: () => void;
  backLabel: string;
  onOpenPlan: () => void;
  openPlanLabel: string;
  onMore: () => void;
  moreLabel: string;
}

/** En-tête du chat d'un plan (V7-ChatPlan) : retour, titre, une ligne d'info, l'effacement, la tablée ; « … » sécurité. */
export function PlanChatHeader({ title, info, erases, seats, seatsA11y, onBack, backLabel, onOpenPlan, openPlanLabel, onMore, moreLabel }: PlanChatHeaderProps) {
  return (
    <View style={styles.root}>
      <IconButton glyph="back" variant="white" label={backLabel} onPress={onBack} />
      <Pressable onPress={onOpenPlan} accessibilityLabel={openPlanLabel} scaleTo={1} style={styles.body}>
        <Text variant="bodyBold" size={17} numberOfLines={2}>
          {title}
        </Text>
        <Text size={15} muted numberOfLines={1}>
          {info}
        </Text>
        {erases ? (
          <View style={styles.erase}>
            <Glyph name="clock" size={14} color={color.mute} />
            <Text variant="bodyBold" size={14} muted numberOfLines={2} style={styles.eraseText}>
              {erases}
            </Text>
          </View>
        ) : null}
        <SeatFaces seats={seats} size={32} accessibilityLabel={seatsA11y} style={styles.faces} />
      </Pressable>
      <IconButton glyph="more" variant="white" label={moreLabel} onPress={onMore} />
    </View>
  );
}

const styles = themed(() => ({
  root: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: color.line },
  body: { flex: 1, gap: 2 },
  erase: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  eraseText: { flex: 1 },
  faces: { marginTop: 6 },
}));
