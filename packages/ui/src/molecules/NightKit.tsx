/**
 * Briques des maquettes W-* (« la nuit qui brille »), aux valeurs exactes : bouton rond de retour, barre d'avancement
 * en segments, boutons pleins et contours, pastille d'en-tête, carte, ligne de liste, puce à point, trois chiffres,
 * réponse en pilule, champ en pilule, étiquette penchée, interrupteur, bulle du minimoa.
 */
import type { Species } from '@blowy/domain';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { type StyleProp, TextInput, type TextInputProps, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { VerreName } from '../assets/verre';
import { At } from '../atoms/At';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { Verre } from '../atoms/Verre';
import { font, kit } from '@blowy/tokens';

import { theme } from '../theme';

// ── Retour ──────────────────────────────────────────────────────────────────

export interface BackDiscProps {
  onPress: () => void;
  accessibilityLabel: string;
  /** Croix (feuille) au lieu de la flèche. */
  close?: boolean;
}

/** Bouton rond de 44 pt, en haut à gauche (left 16, top 58). */
export function BackDisc({ onPress, accessibilityLabel, close }: BackDiscProps) {
  return (
    <At top={58} left={16}>
      <Pressable
        onPress={onPress}
        accessibilityLabel={accessibilityLabel}
        hitSlop={4}
        style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: kit.filetTuile, backgroundColor: kit.carte, alignItems: 'center', justifyContent: 'center' }}
      >
        <Svg width={20} height={20} viewBox="0 0 20 20" fill="none" stroke={kit.blanc} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <Path d={close ? 'M5 5l10 10M15 5 5 15' : 'M12.5 4 6.5 10l6 6'} />
        </Svg>
      </Pressable>
    </At>
  );
}

/** Chevron des lignes de liste (18 pt, lavande). */
export function Chevron() {
  return (
    <Svg width={18} height={18} viewBox="0 0 20 20" fill="none" stroke={kit.texte2} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M7.5 4l6 6-6 6" />
    </Svg>
  );
}

// ── Avancement ──────────────────────────────────────────────────────────────

export interface SegmentsProps {
  /** Nombre de segments. */
  total: number;
  /** Segments allumés. */
  done: number;
  accessibilityLabel?: string;
}

/** Barre d'avancement en segments (left 76, right 20, top 76 ; 6 pt de haut, 4 pt d'écart). */
export function Segments({ total, done, accessibilityLabel }: SegmentsProps) {
  return (
    <At top={76} left={76} right={20}>
      <View
        accessible={!!accessibilityLabel}
        accessibilityRole="progressbar"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ min: 0, max: total, now: done }}
        style={{ flexDirection: 'row', gap: 4 }}
      >
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i < done ? kit.jaune : kit.surface }} />
        ))}
      </View>
    </At>
  );
}

// ── Boutons ─────────────────────────────────────────────────────────────────

export type CtaTone = 'primary' | 'outline' | 'text' | 'danger' | 'dangerText' | 'muted' | 'white' | 'small' | 'smallOutline';

export interface CtaButtonProps {
  label: string;
  onPress?: () => void;
  tone?: CtaTone;
  /** Hauteur (défaut 56 ; 48 ou 44 pour un petit bouton). */
  height?: number;
  width?: number;
  flex?: boolean;
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** Taille du libellé (défaut : 19 en titre pour `primary`, 16 sinon, 14 pour un petit). */
  size?: number;
  /** Graisse du libellé (600 ou 700 selon la maquette). */
  weight?: 600 | 700;
  /** Libellé en Allo (`weight`, défaut 700) au lieu du titre en Bricolage du bouton principal. */
  plain?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Les boutons des maquettes : plein jaune (titre 19), contour (filet 0,22, 16 gras), texte seul, rouge (contour ou
 * texte), atténué, blanc, petits boutons de ligne (44 pt).
 */
export function CtaButton({ label, onPress, tone = 'primary', height, width, flex, disabled, loading, accessibilityLabel, accessibilityHint, size, weight, plain, style }: CtaButtonProps) {
  const small = tone === 'small' || tone === 'smallOutline';
  const h = height ?? (small ? 44 : tone === 'text' || tone === 'dangerText' ? 48 : 56);
  const bg = tone === 'primary' || tone === 'small' ? kit.jaune : tone === 'muted' ? kit.surface : tone === 'white' ? kit.blanc : 'transparent';
  const border = tone === 'outline' || tone === 'smallOutline' ? kit.filetBouton : tone === 'danger' ? kit.dangerTexte : undefined;
  const ink = tone === 'primary' || tone === 'small' || tone === 'white' ? kit.encreJaune : tone === 'muted' ? kit.texte2 : tone === 'danger' || tone === 'dangerText' ? kit.dangerTexte : kit.blanc;
  const title = tone === 'primary' && !plain;
  const px = size ?? (title ? 19 : small ? 14 : tone === 'dangerText' || tone === 'text' ? 15 : 16);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ busy: !!loading }}
      style={[
        { height: h, minHeight: 44, borderRadius: 999, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: small ? 16 : 20 },
        border ? { borderWidth: 1, borderColor: border } : null,
        width !== undefined ? { width, paddingHorizontal: 8 } : null,
        flex ? { flex: 1 } : null,
        disabled ? { opacity: 0.45 } : null,
        style,
      ]}
    >
      <Typo size={px} weight={title ? 'display' : weight ? weight : tone === 'danger' || tone === 'outline' || tone === 'muted' || small || tone === 'dangerText' || tone === 'text' || tone === 'white' ? 700 : 600} color={ink} numberOfLines={1} leading={1.15}>
        {label}
      </Typo>
    </Pressable>
  );
}

/** Bouton principal du bas d'écran (left 16, right 16, bottom 34) et ce qui va dessous. */
/**
 * Barre du bas (bouton principal). `veil` : sur un écran qui défile, un fondu vers le fond de l'écran passe sous la
 * barre, pour que le contenu ne se voie pas, coupé, entre le bouton et le bas de l'écran. Un nombre : la hauteur
 * des boutons quand ils sont empilés (56 par défaut).
 */
export function BottomBar({ children, bottom = 34, gap = 10, row, veil }: { children?: ReactNode; bottom?: number; gap?: number; row?: boolean; veil?: boolean | number }) {
  return (
    <>
      {veil ? (
        <LinearGradient
          pointerEvents="none"
          colors={[theme.fonduBas[0], kit.fond, kit.fond]}
          locations={[0, 0.42, 1]}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bottom + (typeof veil === 'number' ? veil : 56) + 48 }}
        />
      ) : null}
      <At bottom={bottom} left={16} right={16} style={{ gap, flexDirection: row ? 'row' : 'column' }}>
        {children}
      </At>
    </>
  );
}

// ── Pastille d'en-tête ──────────────────────────────────────────────────────

export interface CountChipProps {
  icon: VerreName;
  label: string;
  onPress?: () => void;
  accessibilityLabel?: string;
}

/** Pastille de l'en-tête : objet de verre de 30 pt, chiffre en 15 gras (44 pt de haut, rayon 22). */
export function CountChip({ icon, label, onPress, accessibilityLabel }: CountChipProps) {
  const body = (
    <>
      <Verre name={icon} size={30} />
      <Typo size={15} weight={700}>
        {label}
      </Typo>
    </>
  );
  const style: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingLeft: 8, paddingRight: 14, backgroundColor: kit.carte, borderWidth: 1, borderColor: kit.filetCarte, borderRadius: 22, flexShrink: 0 };
  return onPress ? (
    <Pressable onPress={onPress} accessibilityLabel={accessibilityLabel ?? label} style={style}>
      {body}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={accessibilityLabel ?? label} style={style}>
      {body}
    </View>
  );
}

// ── En-tête ─────────────────────────────────────────────────────────────────

export interface NightHeaderProps {
  /** Petite ligne au-dessus du titre (« Ton minimoa »). */
  kicker?: string;
  title: string;
  /** Corps du titre (40 accueil, 34 écrans d'onglet, 28 écrans poussés). */
  size?: number;
  right?: ReactNode;
  /** Haut de l'en-tête (défaut 62). */
  top?: number;
}

/** En-tête des onglets : petite ligne lavande, titre en capitales, pastille à droite (left 20, right 20, top 62). */
export function NightHeader({ kicker, title, size = 34, right, top = 62 }: NightHeaderProps) {
  return (
    <At top={top} left={20} right={20} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <View style={{ gap: 2, flexShrink: 1 }}>
        {kicker ? (
          <Typo size={13} weight={600} color={kit.texte2}>
            {kicker}
          </Typo>
        ) : null}
        <Typo size={size} weight="display" upper accessibilityRole="header">
          {title}
        </Typo>
      </View>
      {right}
    </At>
  );
}

/** Titre d'un écran poussé (left 72, top 66, 28 pt). */
export function PushedTitle({ title }: { title: string }) {
  return (
    <At top={66} left={72} right={16}>
      <Typo size={28} weight="display" upper accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
        {title}
      </Typo>
    </At>
  );
}

// ── Carte et lignes ─────────────────────────────────────────────────────────

export interface NightCardProps {
  children?: ReactNode;
  /** Marges intérieures (défaut 12). */
  padding?: number;
  paddingLeft?: number;
  paddingHorizontal?: number;
  gap?: number;
  dashed?: boolean;
  /** Fond translucide (bandeau posé sur la carte). */
  glass?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Carte des maquettes : prune, filet 0,12, rayon 32. */
export function NightCard({ children, padding = 12, paddingLeft, paddingHorizontal, gap, dashed, glass, style }: NightCardProps) {
  return (
    <View
      style={[
        { padding, backgroundColor: glass ? kit.bandeau : kit.carte, borderWidth: 1, borderColor: dashed ? kit.pointille : glass ? kit.filetTuile : kit.filetCarte, borderStyle: dashed ? 'dashed' : 'solid', borderRadius: 32, gap },
        paddingHorizontal !== undefined ? { paddingHorizontal } : null,
        paddingLeft !== undefined ? { paddingLeft } : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Petite ligne lavande en tête de carte (« Compte », « Vous deux »). */
export function CardLabel({ children }: { children: string }) {
  return (
    <Typo size={13} weight={600} color={kit.texte2} accessibilityRole="header">
      {children}
    </Typo>
  );
}

export interface ItemRowProps {
  /** À gauche : objet de verre, médaillon… */
  left?: ReactNode;
  title: string;
  subtitle?: string | null;
  /** À droite : bouton, interrupteur, heure… */
  right?: ReactNode;
  chevron?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  titleColor?: string;
}

/** Ligne des cartes : 56 pt au moins, 12 d'écart, titre 16 gras, sous-titre 13 lavande. */
export function ItemRow({ left, title, subtitle, right, chevron, onPress, accessibilityLabel, accessibilityHint, titleColor }: ItemRowProps) {
  const body = (
    <>
      {left}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Typo size={16} weight={700} color={titleColor}>
          {title}
        </Typo>
        {subtitle ? (
          <Typo size={13} color={kit.texte2}>
            {subtitle}
          </Typo>
        ) : null}
      </View>
      {right}
      {chevron ? <Chevron /> : null}
    </>
  );
  const style: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 };
  return onPress ? (
    <Pressable onPress={onPress} scaleTo={1} dimTo={0.7} accessibilityLabel={accessibilityLabel ?? [title, subtitle].filter(Boolean).join(', ')} accessibilityHint={accessibilityHint} style={style}>
      {body}
    </Pressable>
  ) : (
    <View style={style} accessible={!right} accessibilityLabel={right ? undefined : (accessibilityLabel ?? [title, subtitle].filter(Boolean).join(', '))}>
      {body}
    </View>
  );
}

// ── Puces ───────────────────────────────────────────────────────────────────

export interface DotPillProps {
  label: string;
  /** Point jaune (point commun) ou rose / couleur du minimoa (différence, en pointillés). */
  dot?: string;
  dashed?: boolean;
}

/** Puce à point des maquettes (38 pt, 15 gras) ; en pointillés pour la différence. */
export function DotPill({ label, dot = kit.jaune, dashed }: DotPillProps) {
  return (
    <View
      style={[
        { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 38, paddingHorizontal: 14, borderRadius: 999 },
        dashed ? { borderWidth: 1, borderStyle: 'dashed', borderColor: kit.pointilleFort } : { backgroundColor: kit.surface },
      ]}
    >
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: dot }} />
      <Typo size={15} weight={600} style={{ flex: 1 }}>
        {label}
      </Typo>
    </View>
  );
}

// ── Chiffres ────────────────────────────────────────────────────────────────

/** Trois chiffres dans une carte (24 pt en titre, libellé 13 lavande). */
export function StatTriple({ items }: { items: readonly { value: string; label: string }[] }) {
  return (
    <NightCard>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {items.map((it) => (
          <View key={it.label} accessible accessibilityLabel={`${it.value} ${it.label}`} style={{ flex: 1, backgroundColor: kit.surface, borderRadius: 20, paddingVertical: 12, paddingHorizontal: 8, alignItems: 'center', gap: 2 }}>
            <Typo size={24} weight="display" numberOfLines={1}>
              {it.value}
            </Typo>
            <Typo size={13} color={kit.texte2} center>
              {it.label}
            </Typo>
          </View>
        ))}
      </View>
    </NightCard>
  );
}

// ── Réponses, motifs ────────────────────────────────────────────────────────

export interface AnswerPillProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  /** Rayon et hauteur : réponse (28, 64 ; défaut) ou motif de signalement (20, 56). */
  compact?: boolean;
  disabled?: boolean;
}

/** Réponse en pilule pleine largeur (17 gras) ; la choisie est cerclée de jaune. */
export function AnswerPill({ label, selected, onPress, compact, disabled }: AnswerPillProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected: !!selected, checked: !!selected }}
      accessibilityLabel={label}
      style={{
        minHeight: compact ? 56 : 64,
        paddingHorizontal: 18,
        paddingVertical: compact ? 0 : 10,
        justifyContent: 'center',
        borderRadius: compact ? 20 : 28,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? kit.jaune : kit.filetTuile,
        backgroundColor: kit.carte,
      }}
    >
      <Typo size={compact ? 16 : 17} weight={600} leading={1.3}>
        {label}
      </Typo>
    </Pressable>
  );
}

// ── Champ ───────────────────────────────────────────────────────────────────

export interface PillFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
}

/** Champ en pilule (54 pt, 18 gras), son libellé au-dessus (13 lavande). */
export function PillField({ label, ...input }: PillFieldProps) {
  return (
    <View style={{ gap: 6 }}>
      <Typo size={13} weight={600} color={kit.texte2}>
        {label}
      </Typo>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={kit.texte2}
        {...input}
        style={{ height: 54, paddingHorizontal: 20, borderRadius: 999, borderWidth: 1, borderColor: kit.filetChamp, backgroundColor: kit.carte, color: kit.blanc, fontSize: 18, fontFamily: font.bodyBold }}
      />
    </View>
  );
}

/** Même pilule, pour une valeur qui s'ouvre au toucher (langue, date). */
export function PillValue({ label, value, onPress, accessibilityHint }: { label: string; value: string; onPress?: () => void; accessibilityHint?: string }) {
  const box: ViewStyle = { height: 54, paddingHorizontal: 20, borderRadius: 999, borderWidth: 1, borderColor: kit.filetChamp, backgroundColor: kit.carte, justifyContent: 'center' };
  return (
    <View style={{ gap: 6 }}>
      <Typo size={13} weight={600} color={kit.texte2}>
        {label}
      </Typo>
      {onPress ? (
        <Pressable onPress={onPress} scaleTo={1} dimTo={0.7} accessibilityLabel={`${label}, ${value}`} accessibilityHint={accessibilityHint} style={box}>
          <Typo size={18} weight={600}>
            {value}
          </Typo>
        </Pressable>
      ) : (
        <View style={box} accessible accessibilityLabel={`${label}, ${value}`}>
          <Typo size={18} weight={600}>
            {value}
          </Typo>
        </View>
      )}
    </View>
  );
}

// ── Étiquettes ──────────────────────────────────────────────────────────────

export interface TiltTagProps {
  label: string;
  /** Jaune (« 10 KM »), rose (« 12 PLUS LOIN », « 1 BONJOUR À RENDRE ») ou blanc. */
  tone?: 'yellow' | 'pink' | 'white';
  rotate?: number;
  size?: number;
  /** Titre en capitales (Bricolage) ; sinon 13 très gras. */
  display?: boolean;
}

/** Étiquette penchée des maquettes. */
export function TiltTag({ label, tone = 'pink', rotate = -3, size = 14, display = true }: TiltTagProps) {
  const bg = tone === 'yellow' ? kit.jaune : tone === 'white' ? kit.blanc : kit.rose;
  const ink = tone === 'pink' ? kit.encreRose : kit.encreJaune;
  return (
    <View style={{ alignSelf: 'flex-start', transform: [{ rotate: `${rotate}deg` }], backgroundColor: bg, paddingHorizontal: display ? 12 : 10, paddingVertical: display ? 6 : 4, borderRadius: display ? 12 : 10 }}>
      <Typo size={size} weight={display ? 'display' : 800} color={ink} upper tracking={display ? undefined : 0.02}>
        {label}
      </Typo>
    </View>
  );
}

/** Bulle jaune du minimoa (16 en titre, rayon 14). */
export function SayBubble({ text }: { text: string }) {
  return (
    <View accessibilityRole="text" style={{ backgroundColor: kit.jaune, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 14, maxWidth: 340 }}>
      <Typo size={16} weight="display" color={kit.encreJaune} center leading={1.15}>
        {text}
      </Typo>
    </View>
  );
}

// ── Interrupteur ────────────────────────────────────────────────────────────

export interface NightSwitchProps {
  value: boolean;
  onValueChange: (v: boolean) => void;
  accessibilityLabel: string;
  disabled?: boolean;
}

/** Interrupteur des maquettes : 52 × 32, pastille de 26 (nuit sur jaune, lavande sur prune). */
export function NightSwitch({ value, onValueChange, accessibilityLabel, disabled }: NightSwitchProps) {
  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      hitSlop={6}
      style={{ width: 52, height: 32, borderRadius: 16, backgroundColor: value ? kit.jaune : kit.surface, flexShrink: 0, opacity: disabled ? 0.45 : 1 }}
    >
      <View style={{ position: 'absolute', top: 3, left: value ? 23 : 3, width: 26, height: 26, borderRadius: 13, backgroundColor: value ? kit.encreJaune : kit.texte2 }} />
    </Pressable>
  );
}

// ── Disque de soin, tuile de soin ───────────────────────────────────────────

export interface CareDiscProps {
  icon: VerreName;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
}

/** Disque de soin de l'accueil : 76 pt, rayon 30, objet de 54. */
export function CareDisc({ icon, accessibilityLabel, onPress, disabled }: CareDiscProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      style={{ width: 76, height: 76, borderRadius: 30, borderWidth: 1, borderColor: kit.filetTuile, backgroundColor: kit.carte, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.5 : 1 }}
    >
      <Verre name={icon} size={54} />
    </Pressable>
  );
}

export interface CareTileProps {
  icon: VerreName;
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
}

/** Tuile de verre de « S'occuper » : 84 pt, rayon 30, objet de 48, libellé 13 ; la dernière cerclée de jaune. */
export function CareTile({ icon, label, accessibilityLabel, onPress, selected, disabled }: CareTileProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: !!selected }}
      style={{ flex: 1, height: 84, borderRadius: 30, borderWidth: selected ? 2 : 1, borderColor: selected ? kit.jaune : kit.filetTuile, backgroundColor: kit.carte, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.5 : 1 }}
    >
      <Verre name={icon} size={48} />
      <Typo size={13} weight={600}>
        {label}
      </Typo>
    </Pressable>
  );
}

/** Une jauge des maquettes : libellé et pourcentage (13), piste de 10 pt. */
export function NightGauge({ label, value, percent, tint }: { label: string; value: number; percent: string; tint: string }) {
  return (
    <View style={{ flex: 1, gap: 6 }} accessible accessibilityRole="progressbar" accessibilityLabel={`${label} : ${percent}`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Typo size={13} weight={600}>
          {label}
        </Typo>
        <Typo size={13} weight={600} color={kit.texte2}>
          {percent}
        </Typo>
      </View>
      <View style={{ height: 10, borderRadius: 5, backgroundColor: kit.surface, overflow: 'hidden' }}>
        <View style={{ width: `${Math.max(0, Math.min(100, value))}%`, height: 10, borderRadius: 5, backgroundColor: tint }} />
      </View>
    </View>
  );
}

/** Couleur de halo et de cercle d'une espèce (W-*) : Nino lime, Suzie rose, Gaston orange, Pia violet. */
export const speciesRing: Record<Species, string> = { nino: kit.lime, suzie: kit.rose, gaston: kit.orange, pia: kit.violet };
