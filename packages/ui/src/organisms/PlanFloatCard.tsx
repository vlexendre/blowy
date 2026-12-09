import { type ReactNode } from 'react';
import { View } from 'react-native';

import { Objet } from '../atoms/Objet';
import { PetBadge } from '../atoms/PetBadge';
import { PetsPeek } from '../atoms/PetsPeek';
import type { ObjetName } from '../assets/objets';
import { InkProvider } from '../lib/ink';
import { InsetRadius } from '../lib/inset';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { SeatFaces, type SeatFace } from '../molecules/SeatFaces';
import { balanceTitle } from '../lib/balance';
import { color, petTint, placePastel, inner, radius, shadow, theme, themed } from '../theme';
import type { PlaceKind, Species } from '@blowy/domain';
import type { PetLook } from '../types';

export interface PlanFloatCardProps {
  title: string;
  info: string;
  seats: readonly SeatFace[];
  seatsA11y: string;
  /** Le seul bouton principal (« J’en suis ») ou l'état (« Tu es partant »). */
  action?: ReactNode;
  /** Toucher la carte (hors bouton) ouvre la fiche. */
  onOpen: () => void;
  openA11y: string;
  /**
   * Plan mis en avant : la phrase du minimoa (« Celui-là, il est pour toi. »), dans la carte, avec son médaillon. Elle
   * remplace la bulle qui flottait au-dessus : sur la carte du Quartier, un seul bloc flotte en plus de la carte du plan.
   */
  says?: { pet: PetLook; line: string };
  /** Passe « chaleur » : la carte prend la teinte pastel du type de lieu… */
  tint?: PlaceKind;
  /** …l'objet réel du lieu déborde de son coin haut droit (60 pt)… */
  objet?: ObjetName;
  /** …et les minimoas de la tablée passent la tête au-dessus de son bord. */
  peek?: readonly Species[];
}

/** Carte d'un plan choisi sur la carte du Quartier : titre, une ligne d'info, la tablée, un bouton. */
export function PlanFloatCard({ title, info, seats, seatsA11y, action, onOpen, openA11y, says, tint, objet, peek }: PlanFloatCardProps) {
  const tinted = tint ? { backgroundColor: placePastel(tint) } : null;
  return (
    <View style={peek?.length ? styles.withPeek : null}>
      {peek?.length ? <PetsPeek species={peek} /> : null}
      <InsetRadius.Provider value={inner(radius.card, 14)}>
      <InkProvider value={tint ? theme.pastel.encre : color.white} mute={tint ? theme.pastel.texte2 : color.mute} trait={tint ? theme.pastel.trait : undefined}>
    <View style={[styles.card, tinted]}>
      {/* Un seul élément pour VoiceOver : ouvrir, l'heure et le lieu, la phrase du minimoa, la tablée. */}
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={[openA11y, info, says?.line, seatsA11y].filter(Boolean).join('. ')}
        scaleTo={1}
        style={styles.top}
      >
        <Text variant="bodyBold" size={19} numberOfLines={3} style={objet ? styles.titleBeside : null}>
          {balanceTitle(title)}
        </Text>
        <Text size={15} muted numberOfLines={1}>
          {info}
        </Text>
        {says ? (
          <View style={styles.says}>
            <PetBadge species={says.pet.species} outfit={says.pet.outfit} size={28} background={petTint[says.pet.species]} />
            <Text size={15} style={styles.saysLine}>
              {says.line}
            </Text>
          </View>
        ) : null}
        <SeatFaces seats={seats} size={40} accessibilityLabel={seatsA11y} style={styles.seats} />
      </Pressable>
      {action}
    </View>
      </InkProvider>
      </InsetRadius.Provider>
      {objet ? <Objet name={objet} size={60} style={styles.objet} /> : null}
    </View>
  );
}

const styles = themed(() => ({
  card: { backgroundColor: color.panel, borderRadius: radius.card, padding: 14, gap: 12, ...shadow.card },
  top: { gap: 4 },
  says: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  saysLine: { flexShrink: 1 },
  seats: { marginTop: 8 },
  withPeek: { marginTop: 30 },
  // L'objet du lieu déborde du coin haut droit ; le titre lui laisse sa place.
  objet: { position: 'absolute', top: -22, right: 14 },
  titleBeside: { paddingRight: 68 },
}));
