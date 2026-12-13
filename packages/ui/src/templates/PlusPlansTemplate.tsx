import type { Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { View } from 'react-native';

import type { VerreName } from '../assets/verre';
import { At } from '../atoms/At';
import { Glow } from '../atoms/Glow';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { Verre } from '../atoms/Verre';
import { BackDisc, CtaButton, NightCard } from '../molecules/NightKit';
import type { PlusOfferTile } from '../organisms/PlusOfferPair';
import { Canvas } from './Canvas';
import { useSheet } from './SheetTemplate';

/** Un avantage (W-B8) : objet de verre, titre, au plus une ligne grise. */
export interface PlusPlansPerk {
  key: string;
  objet: VerreName;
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

const STATUS_TINT = { info: kit.texte2, success: kit.jaune, error: kit.dangerTexte } as const;

/**
 * Minimoa+ (W-B8), au point près : le halo d'or, le cadenas de verre (130 pt) à 70, « VOIS PLUS LOIN » (38 pt) à 204,
 * trois avantages dans une carte à 262, les offres côte à côte à 482 (prix du magasin, la choisie cerclée de jaune),
 * le bouton puis la ligne de renouvellement (montant et période, App Store 3.1.2) ; dessous, « Restaurer · Conditions ·
 * Confidentialité » (toujours visibles, hors maquette mais exigés par Apple).
 */
export function PlusPlansTemplate<K extends string>({
  onClose,
  closeLabel,
  title,
  headline,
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
  const sheet = useSheet();
  const close = sheet ? sheet.close : onClose;
  const legal = [...(restoreLabel && onRestore ? [{ label: restoreLabel, onPress: onRestore, restore: true }] : []), ...links.map((l) => ({ ...l, restore: false }))];
  return (
    <Canvas>
      <Glow color={kit.or} size={520} top={-60} opacity={0.3} />
      <BackDisc onPress={close} accessibilityLabel={closeLabel} />
      <At top={70} center>
        <View accessible accessibilityRole="image" accessibilityLabel={title}>
          <Verre name="cadenas" size={130} float />
        </View>
      </At>
      <At top={204} left={24} right={24}>
        <Typo size={38} weight="display" upper center leading={0.98} accessibilityRole="header">
          {headline}
        </Typo>
      </At>
      <At top={262} left={16} right={16}>
        <NightCard gap={2}>
          {perks.map((p) => (
            <View key={p.key} accessible accessibilityLabel={p.text ? `${p.title}. ${p.text}` : p.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}>
              <Verre name={p.objet} size={48} />
              <View style={{ flex: 1, gap: 2 }}>
                <Typo size={16} weight={700}>
                  {p.title}
                </Typo>
                {p.text ? (
                  <Typo size={13} color={kit.texte2}>
                    {p.text}
                  </Typo>
                ) : null}
              </View>
            </View>
          ))}
        </NightCard>
      </At>
      <At top={482} left={16} right={16} gap={8}>
        {member ? (
          <NightCard padding={14} gap={10}>
            <Typo size={19} weight={700}>
              {member.title}
            </Typo>
            <Typo size={15} color={kit.texte2}>
              {member.summary}
            </Typo>
            {member.manageLabel && member.onManage ? <CtaButton label={member.manageLabel} tone="outline" onPress={member.onManage} /> : null}
          </NightCard>
        ) : offers?.length ? (
          <View accessibilityRole="radiogroup" accessibilityLabel={offersLabel} style={{ flexDirection: 'row', gap: 8 }}>
            {offers.map((o) => {
              const on = o.key === selected;
              return (
                <Pressable
                  key={o.key}
                  onPress={() => onSelect?.(o.key)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on, checked: on }}
                  accessibilityLabel={o.accessibilityLabel}
                  style={{ flex: 1, height: 104, borderRadius: 28, borderWidth: on ? 2 : 1, borderColor: on ? kit.jaune : kit.filetChamp, backgroundColor: kit.carte, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: 4 }}
                >
                  <Typo size={13} weight={600} color={kit.texte2}>
                    {o.name}
                  </Typo>
                  <Typo size={20} weight="display" numberOfLines={1} adjustsFontSizeToFit leading={1.2}>
                    {o.amount}
                  </Typo>
                  <Typo size={13} color={o.badge ? kit.jaune : kit.texte2} numberOfLines={1} adjustsFontSizeToFit>
                    {o.line}
                  </Typo>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {devNote ? (
          <Typo size={13} color={kit.texte2} center>
            {devNote}
          </Typo>
        ) : null}
      </At>
      <At bottom={14} left={16} right={16} gap={10}>
        {status ? (
          <Typo size={14} weight={600} color={STATUS_TINT[status.tone]} center accessibilityLiveRegion="polite">
            {status.text}
          </Typo>
        ) : null}
        {!member && ctaLabel ? <CtaButton label={ctaLabel} onPress={onCta} disabled={ctaDisabled || !onCta} loading={ctaLoading} /> : null}
        {!member && renewal ? (
          <Typo size={13} leading={1.4} color={kit.texte2} center>
            {renewal.strong}
            {renewal.rest}
          </Typo>
        ) : null}
        {freeNote ? (
          <Typo size={15} weight={700} center>
            {freeNote}
          </Typo>
        ) : null}
        <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', marginTop: -8 }}>
          {legal.map((l, i) => (
            <View key={l.label} style={{ flexDirection: 'row', alignItems: 'center' }}>
              {i > 0 ? (
                <Typo size={13} color={kit.texte2} accessibilityElementsHidden importantForAccessibility="no">
                  ·
                </Typo>
              ) : null}
              <Pressable onPress={l.onPress} disabled={l.restore && restoreLoading} accessibilityRole={l.restore ? 'button' : 'link'} accessibilityLabel={l.label} style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', paddingHorizontal: 6 }}>
                <Typo size={13} color={kit.texte2} style={{ textDecorationLine: 'underline' }}>
                  {l.label}
                </Typo>
              </Pressable>
            </View>
          ))}
        </View>
      </At>
    </Canvas>
  );
}
