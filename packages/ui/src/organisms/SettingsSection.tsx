import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Text } from '../atoms/Text';
import { ListRow, type ListRowProps } from '../molecules/ListRow';
import { color, density, radius, size, space, type, veil, themed } from '../theme';

export interface SettingsSectionProps {
  title?: string;
  /** Lignes décrites en données (la dernière n'a pas de filet)… */
  rows?: readonly (ListRowProps & { key: string })[];
  /** …ou contenu libre. */
  children?: ReactNode;
  /** Texte d'aide sous la section. */
  footer?: string;
  /** `group` : carte bordée (`.grp`, défaut) ; `plain` : lignes posées sur le fond (liste courte de Moi). */
  variant?: 'group' | 'plain';
  /** Fond de la carte : `panel` (défaut) ou `raised` (`color.card`, dans une feuille comme V6-LienOptions). */
  tone?: 'panel' | 'raised';
  style?: StyleProp<ViewStyle>;
}

/** Groupe de réglages : titre en capitales (`.sec`), lignes dans une carte, aide. */
export function SettingsSection({ title, rows, children, footer, variant = 'group', tone = 'panel', style }: SettingsSectionProps) {
  const plain = variant === 'plain';
  // W-D1 : en carte, le titre est dans la carte, en casse normale ; en liste posée sur le fond, au-dessus.
  const heading = title ? (
    <Text variant="bodyBold" size={13} muted style={plain ? styles.sec : styles.secIn} accessibilityRole="header">
      {title}
    </Text>
  ) : null;
  return (
    <View style={[styles.base, style]}>
      {plain ? heading : null}
      <View style={plain ? null : [styles.group, tone === 'raised' && styles.raised]}>
        {plain ? null : heading}
        {rows?.map(({ key, style: rowStyle, ...row }, i) => (
          <ListRow
            key={key}
            divider={i < rows.length - 1}
            {...row}
            style={[plain && styles.plainRow, rowStyle]}
          />
        ))}
        {children}
      </View>
      {footer ? (
        <Text variant="small" size={13} muted style={styles.footer}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

const styles = themed(() => ({
  base: { gap: space.sm },
  sec: { paddingHorizontal: space.xs + 2 },
  secIn: { paddingTop: 12, paddingBottom: 2 },
  group: {
    backgroundColor: color.panel,
    borderWidth: size.border,
    borderColor: veil.line,
    borderRadius: radius.card,
    paddingHorizontal: density.cardPad,
    paddingVertical: 2,
  },
  raised: { backgroundColor: color.card },
  plainRow: { minHeight: density.listRow, paddingHorizontal: space.xs, borderBottomColor: veil.line },
  footer: { paddingHorizontal: space.xs + 2 },
}));
