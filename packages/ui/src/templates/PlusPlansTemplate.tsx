import type { Species } from '@blowy/domain';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ObjetName } from '../assets/objets';
import { Button } from '../atoms/Button';
import { IconButton } from '../atoms/IconButton';
import { Objet } from '../atoms/Objet';
import { Panel } from '../atoms/Panel';
import { DressedPet } from '../atoms/DressedPet';
import { Pressable } from '../atoms/Pressable';
import { RichText } from '../atoms/RichText';
import { Text } from '../atoms/Text';
import { Title } from '../atoms/Title';
import { InkProvider } from '../lib/ink';
import { layout } from '../lib/styles';
import { Appear } from '../motion/Appear';
import { type PlusOfferTile, PlusOfferPair } from '../organisms/PlusOfferPair';
import { color, live, radius, SCENE_INK, space, speciesGradient, themed } from '../theme';
import { SheetHandle, useSheet } from './SheetTemplate';

/** Un avantage (V7-Plus) : objet réel, titre, au plus une ligne grise. */
export interface PlusPlansPerk {
  key: string;
  objet: ObjetName;
  title: string;
  text?: string | null;
}

export interface PlusPlansTemplateProps<K extends string> {
  onClose: () => void;
  closeLabel: string;
  /** « MINIMOA+ ». */
  title: string;
  /** « Ce soir, tu choisis ta table. » */
  headline: string;
  species: Species;
  /** Tenue du minimoa de la personne (sinon nu). */
  outfit?: Record<string, string> | null;
  perks: readonly PlusPlansPerk[];
  offers?: readonly PlusOfferTile<K>[];
  selected?: K;
  onSelect?: (key: K) => void;
  offersLabel?: string;
  /**
   * Ligne de renouvellement au-dessus du bouton (App Store 3.1.2) : le montant facturé et sa période en gras
   * (« 59,99 € par an »), puis le reste (« , payé aujourd’hui. Renouvellement automatique, annulable à tout moment. »).
   */
  renewal?: { strong: string; rest: string } | null;
  ctaLabel?: string;
  onCta?: () => void;
  ctaDisabled?: boolean;
  ctaLoading?: boolean;
  status?: { tone: 'info' | 'success' | 'error'; text: string } | null;
  devNote?: string | null;
  /** Déjà membre : son abonnement et « Gérer mon abonnement » à la place des offres. */
  member?: { title: string; summary: string; manageLabel?: string; onManage?: () => void } | null;
  /** « Rejoindre un plan reste gratuit. » */
  freeNote?: string | null;
  restoreLabel?: string;
  onRestore?: () => void;
  restoreLoading?: boolean;
  /** Conditions, Confidentialité : toujours visibles, même si l'offre n'a pas chargé. */
  links: readonly { label: string; onPress: () => void }[];
}

/** Petit écran (375 × 667) : scène réduite, tout le reste garde sa place. */
const SHORT = 740;

const STATUS_TINT = live(() => ({ info: color.link, success: color.ok, error: color.danger } as const));

/**
 * Minimoa+ des builds « Plans » (V7-Plus) : une scène de la couleur du minimoa (marque, titre, croix, le minimoa
 * derrière son cordon de velours), trois avantages à objet réel, deux offres côte à côte. Barre fixe en bas : la ligne
 * de renouvellement (montant et période en gras), « S’abonner », « Rejoindre un plan reste gratuit. », puis
 * « Restaurer · Conditions · Confidentialité » (cibles de 44 pt). Le prix reste près du bouton en 375.
 */
export function PlusPlansTemplate<K extends string>({
  onClose,
  closeLabel,
  title,
  headline,
  species,
  outfit,
  perks,
  offers,
  selected,
  onSelect,
  offersLabel,
  renewal,
  ctaLabel,
  onCta,
  ctaDisabled,
  ctaLoading,
  status,
  devNote,
  member,
  freeNote,
  restoreLabel,
  onRestore,
  restoreLoading,
  links,
}: PlusPlansTemplateProps<K>) {
  const insets = useSafeAreaInsets();
  const short = useWindowDimensions().height < SHORT;
  const sheet = useSheet();
  const top = sheet ? 10 : insets.top + 8;
  const close = sheet ? sheet.close : onClose;
  const sceneH = short ? 150 : 236;
  const legal = [...(restoreLabel && onRestore ? [{ label: restoreLabel, onPress: onRestore, restore: true }] : []), ...links.map((l) => ({ ...l, restore: false }))];

  return (
    <View style={styles.root}>
      <ScrollView style={layout.fill} contentContainerStyle={[styles.content, { paddingTop: top }]} showsVerticalScrollIndicator={false}>
        <SheetHandle>
          <Panel gradient={speciesGradient[species]} radius={radius.scene} padding="none" ink={SCENE_INK} overflow style={{ height: sceneH }}>
            <View style={styles.sceneText}>
              <Title text={title} size={short ? 30 : 36} color={SCENE_INK} />
              <Text size={short ? 16 : 17} color={SCENE_INK} style={styles.headline}>
                {headline}
              </Text>
            </View>
            <Objet name="corde-velours" size={short ? 84 : 124} style={[styles.rope, short && styles.ropeShort]} />
            <View style={styles.pet}>
              <DressedPet species={species} outfit={outfit ?? null} pose="coucou" size={short ? 100 : 168} animated />
            </View>
            <Objet name="ticket-or" size={short ? 40 : 54} float style={[styles.ticket, short && styles.ticketShort]} />
          </Panel>
          <IconButton glyph="close" variant="dark" label={closeLabel} onPress={close} style={styles.close} />
        </SheetHandle>

        <View style={[styles.perks, short && styles.perksShort]}>
          {perks.map((p, i) => (
            <Appear key={p.key} delay={120 + i * 40} distance={6}>
              <View style={styles.perk} accessible accessibilityLabel={p.text ? `${p.title}. ${p.text}` : p.title}>
                <Objet name={p.objet} size={short ? 36 : 44} />
                <View style={layout.grow}>
                  <Text variant="bodyBold" size={short ? 16 : 17}>
                    {p.title}
                  </Text>
                  {/* Petit écran : la ligne grise se lit par VoiceOver, les offres restent au premier écran. */}
                  {p.text && !short ? (
                    <Text size={short ? 14 : 15} muted>
                      {p.text}
                    </Text>
                  ) : null}
                </View>
              </View>
            </Appear>
          ))}
        </View>

        {member ? (
          <View style={styles.member}>
            <Text variant="bodyHeavy" size={19}>
              {member.title}
            </Text>
            <Text size={15} muted>
              {member.summary}
            </Text>
            {member.manageLabel && member.onManage ? <Button label={member.manageLabel} variant="off" onPress={member.onManage} /> : null}
          </View>
        ) : offers?.length ? (
          <PlusOfferPair offers={offers} selected={selected} onSelect={onSelect} label={offersLabel} compact={short} />
        ) : null}

        {devNote ? (
          <Text size={13} muted center>
            {devNote}
          </Text>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        {status ? (
          <View style={[layout.row, styles.status]} accessibilityRole={status.tone === 'error' ? 'alert' : 'summary'} accessibilityLiveRegion="polite">
            <View style={[styles.statusDot, { backgroundColor: STATUS_TINT[status.tone] }]} />
            <Text variant="bodyBold" size={14} color={STATUS_TINT[status.tone]} style={layout.grow}>
              {status.text}
            </Text>
          </View>
        ) : null}
        {!member && renewal ? (
          <RichText
            size={14}
            variant="body"
            style={styles.renewal}
            runs={[
              { text: renewal.strong, variant: 'bodyBold' },
              { text: renewal.rest, muted: true },
            ]}
          />
        ) : null}
        {!member && ctaLabel ? <Button label={ctaLabel} onPress={onCta} disabled={ctaDisabled || !onCta} loading={ctaLoading} /> : null}
        {freeNote ? (
          <InkProvider value={color.white}>
            <Text variant="bodyBold" size={15} center>
              {freeNote}
            </Text>
          </InkProvider>
        ) : null}
        <View style={styles.legal}>
          {legal.map((l, i) => (
            <View key={l.label} style={[layout.row, styles.legalCell]}>
              {i > 0 ? (
                <Text size={14} muted style={styles.dot} importantForAccessibility="no" accessibilityElementsHidden>
                  ·
                </Text>
              ) : null}
              <Pressable
                onPress={l.onPress}
                disabled={l.restore && restoreLoading}
                accessibilityRole={l.restore ? 'button' : 'link'}
                accessibilityLabel={l.label}
                style={styles.legalItem}
              >
                <Text size={14} muted style={styles.underline}>
                  {l.label}
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = themed(() => ({
  root: { flex: 1, backgroundColor: color.night },
  content: { paddingHorizontal: 16, paddingBottom: space.md, gap: 14 },
  sceneText: { paddingTop: 20, paddingLeft: 20, paddingRight: 72, gap: 4, zIndex: 1 },
  headline: { fontWeight: '500' },
  rope: { position: 'absolute', left: 14, bottom: -6 },
  ropeShort: { left: 96, bottom: -4 },
  pet: { position: 'absolute', right: 6, bottom: -8 },
  ticket: { position: 'absolute', right: 2, bottom: 70 },
  ticketShort: { bottom: 24, right: 0 },
  // Croix : disque d'encre des scènes, à 16 pt du coin de la scène (cible 44 pt).
  close: { position: 'absolute', top: 16, right: 16 },
  perks: { gap: 10, paddingHorizontal: 4 },
  perksShort: { gap: 6 },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 44 },
  member: { gap: space.md, padding: 14, borderRadius: radius.card, backgroundColor: color.panel },
  footer: { paddingHorizontal: 16, paddingTop: 8, gap: 8, backgroundColor: color.night },
  status: { gap: space.sm, alignItems: 'center' },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  renewal: { textAlign: 'center', lineHeight: 20 },
  legal: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', marginTop: -4 },
  legalCell: { alignItems: 'center' },
  legalItem: { minHeight: 44, minWidth: 44, justifyContent: 'center', paddingHorizontal: 6 },
  dot: { paddingHorizontal: 2 },
  underline: { textDecorationLine: 'underline' },
}));
