import { type ReactNode } from 'react';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Glyph } from '../atoms/Glyph';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import type { PlaceKind, Species } from '@blowy/domain';
import { PetsPeek } from '../atoms/PetsPeek';
import { InkProvider } from '../lib/ink';
import { InsetRadius } from '../lib/inset';
import { color, placePastel, inner, radius, shadow, theme, themed } from '../theme';

export interface TonightCardProps {
  /** « Ce soir · 5 plans » : un lien (navigation) vers le Quartier, pas un bouton. */
  title: string;
  titleA11y: string;
  onTitle: () => void;
  /** Une ligne de plan (`PlanRow`) : mon plan de ce soir, ou celui que le minimoa met en avant. */
  row?: ReactNode;
  /** Le bouton principal, seulement quand il n'y en a pas d'autre à l'écran (« Ouvrir le chat du plan »). */
  action?: { label: string; onPress: () => void } | null;
  /** Passe « chaleur » : teinte pastel du lieu du plan montré… */
  tint?: PlaceKind | null;
  /** …et les minimoas de la tablée qui passent la tête au-dessus du bord. */
  peek?: readonly Species[];
}

/** Bloc « Ce soir » de l'accueil (V7-Accueil) : l'en-tête qui mène au Quartier, une ligne de plan, un bouton au plus. */
export function TonightCard({ title, titleA11y, onTitle, row, action, tint, peek }: TonightCardProps) {
  return (
    <View style={peek?.length ? styles.withPeek : null}>
      {peek?.length ? (
        <View style={styles.peek}>
          <PetsPeek species={peek} size={50} />
        </View>
      ) : null}
      <InsetRadius.Provider value={inner(radius.card, 14)}>
      <InkProvider value={tint ? theme.pastel.encre : color.white} mute={tint ? theme.pastel.texte2 : color.mute} trait={tint ? theme.pastel.trait : undefined}>
    <View style={[styles.card, tint ? { backgroundColor: placePastel(tint) } : null]}>
      <Pressable onPress={onTitle} accessibilityRole="link" accessibilityLabel={titleA11y} style={styles.head}>
        <Text variant="bodyBold" size={18} style={styles.title}>
          {title}
        </Text>
        <Glyph name="chevron" size={16} color={tint ? theme.pastel.texte2 : color.mute} />
      </Pressable>
      {row}
      {action ? <Button label={action.label} onPress={action.onPress} block /> : null}
    </View>
      </InkProvider>
      </InsetRadius.Provider>
    </View>
  );
}

const styles = themed(() => ({
  card: { backgroundColor: color.panel, borderRadius: radius.card, paddingHorizontal: 14, paddingVertical: 6, paddingBottom: 14, ...shadow.card },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  title: { flex: 1 },
  withPeek: { marginTop: 28 },
  peek: { position: 'absolute', top: 0, right: 60, width: 140, height: 0 },
}));
