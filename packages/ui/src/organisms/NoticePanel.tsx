import type { Outfit, Species } from '@blowy/domain';
import { type ReactNode } from 'react';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { DressedPet } from '../atoms/DressedPet';
import { Text } from '../atoms/Text';
import { space, themed } from '../theme';

export interface NoticePanelProps {
  /** Le minimoa qui parle (en entier, habillé). */
  pet?: { species: Species; outfit?: Outfit | null } | null;
  /** Taille du minimoa (en entier, couvre-chef compris). Défaut 120. */
  petSize?: number;
  title: string;
  text?: string;
  /** Le seul bouton principal. */
  actionLabel?: string;
  onAction?: () => void;
  loading?: boolean;
  /** Lien secondaire (44 pt), sous le bouton. */
  linkLabel?: string;
  onLink?: () => void;
  children?: ReactNode;
}

/** Panneau d'un état (sans position, hors zone, vide) : le minimoa, une phrase, un bouton, un lien. */
export function NoticePanel({ pet, petSize = 120, title, text, actionLabel, onAction, loading, linkLabel, onLink, children }: NoticePanelProps) {
  return (
    <View style={styles.root}>
      {pet ? <DressedPet species={pet.species} outfit={pet.outfit} size={petSize} animated style={{ marginTop: Math.round(petSize * 0.2) }} /> : null}
      <Text variant="bodyBold" size={22} center accessibilityRole="header">
        {title}
      </Text>
      {text ? (
        <Text size={16} muted center>
          {text}
        </Text>
      ) : null}
      {children}
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} loading={loading} block style={styles.action} /> : null}
      {linkLabel && onLink ? <Button label={linkLabel} onPress={onLink} variant="link" /> : null}
    </View>
  );
}

const styles = themed(() => ({
  root: { alignItems: 'center', gap: space.sm, paddingBottom: space.sm },
  action: { alignSelf: 'stretch', marginTop: space.sm },
}));
