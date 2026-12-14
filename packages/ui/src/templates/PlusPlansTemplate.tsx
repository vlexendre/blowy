import type { Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { useWindowDimensions, View } from 'react-native';

import type { VerreName } from '../assets/verre';
import { At } from '../atoms/At';
import { Glow } from '../atoms/Glow';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { Verre } from '../atoms/Verre';
import { BackDisc, CtaButton, NightCard } from '../molecules/NightKit';
import { useCanvasTop } from '../lib/canvas';
import { Canvas } from './Canvas';
import { useSheet } from './SheetTemplate';

/** Un avantage (W-B8) : objet de verre, titre, au plus une ligne grise. */
export interface PlusPlansPerk {
  key: string;
  objet: VerreName;
  title: string;
  text?: string | null;
}

/** Une formule (W-B8) : « Minimoa+ · 1 an », « 7 jours offerts », le prix du magasin, « soit 5,00 € par mois ». */
export interface PlusPlanCard<K extends string> {
  key: K;
  /** Nom de l'abonnement et durée. */
  name: string;
  /** Sous le nom : l'essai offert (jaune, « 7 jours offerts ») ou « Payé aujourd’hui » (lavande). */
  line?: string | null;
  lineHighlight?: boolean;
  /** Montant facturé, localisé par le magasin : la mention la plus visible de la carte. */
  amount: string;
  /** Équivalent mensuel, subordonné (annuel seulement). */
  sub?: string | null;
  accessibilityLabel: string;
}

/** Une étape de la frise de l'essai : la date (en gras) et ce qui s'y passe. */
export interface PlusTimelineStep {
  key: string;
  when: string;
  what: string;
}

export interface PlusPlansTemplateProps<K extends string> {
  onClose: () => void;
  closeLabel: string;
  /** Libellé du cadenas (« Minimoa+ »). */
  title: string;
  /** « 3 minimoas compatibles entre 10 et 20 km », ou « Vois plus loin ». */
  headline: string;
  /** Gardés pour les appels existants (le minimoa n'est pas sur cette feuille). */
  species?: Species;
  outfit?: Record<string, string> | null;
  perks: readonly PlusPlansPerk[];
  /** Frise de l'essai (seulement si la personne y a droit). */
  timeline?: readonly PlusTimelineStep[] | null;
  timelineLabel?: string;
  /** Formules visibles (la choisie en premier tant que les autres sont repliées). */
  offers?: readonly PlusPlanCard<K>[];
  selected?: K;
  onSelect?: (key: K) => void;
  offersLabel?: string;
  /** « Voir les autres formules » (absent une fois dépliées). */
  moreLabel?: string;
  onMore?: () => void;
  /** Ligne du prix et du renouvellement sous le bouton (App Store 3.1.2), toujours visible avec une offre. */
  legalLine?: string | null;
  ctaLabel?: string;
  onCta?: () => void;
  ctaDisabled?: boolean;
  ctaLoading?: boolean;
  status?: { tone: 'info' | 'success' | 'error'; text: string } | null;
  devNote?: string | null;
  /** Déjà membre : son abonnement (date de renouvellement) et « Gérer mon abonnement » à la place des offres. */
  member?: { title: string; summary: string; manageLabel?: string; onManage?: () => void } | null;
  restoreLabel?: string;
  onRestore?: () => void;
  restoreLoading?: boolean;
  /** Conditions, Confidentialité : toujours visibles, même si l'offre n'a pas chargé. */
  links: readonly { label: string; onPress: () => void }[];
  /**
   * Offre de fin d'inscription (W-A9) : « Ton bonjour est parti. » au-dessus d'un titre de 21 pt, les avantages à 226,
   * le bouton à 596 et « Continuer sans Minimoa+ » (48 pt) sous la ligne du prix.
   */
  kicker?: string | null;
  continueAction?: { label: string; onPress: () => void } | null;
}

const STATUS_TINT = { info: kit.texte2, success: kit.jaune, error: kit.dangerTexte } as const;
const TRAIL = 'rgba(255,184,0,0.35)';

function Timeline({ steps, label }: { steps: readonly PlusTimelineStep[]; label?: string }) {
  return (
    <View
      accessibilityLabel={label}
      style={{ backgroundColor: kit.carte, borderWidth: 1, borderColor: kit.filetCarte, borderRadius: 28, paddingTop: 14, paddingHorizontal: 16, paddingBottom: 6, gap: 8 }}
    >
      {steps.map((s, i) => (
        <View key={s.key} accessible accessibilityLabel={`${s.when}. ${s.what}`} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', minHeight: 34 }}>
          <View style={{ width: 12, height: 12, marginTop: 3, borderRadius: 6, borderWidth: 2, borderColor: kit.jaune, backgroundColor: i === 0 ? kit.jaune : 'transparent' }} />
          {i < steps.length - 1 ? <View style={{ position: 'absolute', left: 5, top: 16, bottom: -10, width: 2, backgroundColor: TRAIL }} /> : null}
          <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Typo size={14} weight={700}>
              {s.when}
            </Typo>
            <Typo size={14} color={kit.texte2} style={{ textAlign: 'right', flexShrink: 1 }}>
              {s.what}
            </Typo>
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Minimoa+ (W-B8), au point près : le halo d'or, le cadenas de verre (84 pt) à 50, le titre (25 pt) à 140, trois
 * avantages dans une carte à 210, la frise de l'essai, la formule choisie cerclée de jaune (nom, durée, montant facturé
 * du magasin en grand ; « soit … par mois » dessous), « Voir les autres formules », le bouton, la ligne du prix et du
 * renouvellement (App Store 3.1.2), puis « Restaurer · Conditions · Confidentialité ». La colonne défile quand les
 * autres formules sont dépliées.
 */
export function PlusPlansTemplate<K extends string>({
  onClose,
  closeLabel,
  title,
  headline,
  perks,
  timeline,
  timelineLabel,
  offers,
  selected,
  onSelect,
  offersLabel,
  moreLabel,
  onMore,
  legalLine,
  ctaLabel,
  onCta,
  ctaDisabled,
  ctaLoading,
  status,
  devNote,
  member,
  restoreLabel,
  onRestore,
  restoreLoading,
  links,
  kicker,
  continueAction,
}: PlusPlansTemplateProps<K>) {
  const a9 = !!kicker;
  const sheet = useSheet();
  const close = sheet ? sheet.close : onClose;
  const legal = [...(restoreLabel && onRestore ? [{ label: restoreLabel, onPress: onRestore, restore: true }] : []), ...links.map((l) => ({ ...l, restore: false }))];
  const head = (
    <>
      <Glow color={kit.or} size={520} top={-120} opacity={0.28} />
      <BackDisc onPress={close} accessibilityLabel={closeLabel} close />
      <At top={50} center>
        <View accessible accessibilityRole="image" accessibilityLabel={title}>
          <Verre name="cadenas" size={84} />
        </View>
      </At>
      <At top={a9 ? 132 : 140} left={24} right={24}>
        {kicker ? (
          <Typo size={14} weight={600} color={kit.jaune} center style={{ marginBottom: 6 }}>
            {kicker}
          </Typo>
        ) : null}
        <Typo size={a9 ? 21 : 25} weight="display" upper center leading={a9 ? 1.06 : 1.04} accessibilityRole="header">
          {headline}
        </Typo>
      </At>
    </>
  );
  // Le bouton et les mentions restent à 652 (W-B8) ; la colonne des formules défile au-dessus, sans passer dessous.
  const { height } = useWindowDimensions();
  const ctaTop = useCanvasTop(a9 ? 596 : 652);
  const reserve = Math.max(0, height - ctaTop + 8);
  const fixedBlock = (
        <View style={{ gap: 10 }}>
        {status ? (
          <Typo size={14} weight={600} color={STATUS_TINT[status.tone]} center accessibilityLiveRegion="polite">
            {status.text}
          </Typo>
        ) : null}
        {!member && ctaLabel ? <CtaButton label={ctaLabel} onPress={onCta} disabled={ctaDisabled || !onCta} loading={ctaLoading} size={19} /> : null}
        {!member && legalLine ? (
          <Typo size={14} leading={1.4} center>
            {legalLine}
          </Typo>
        ) : null}
        {continueAction ? (
          <Pressable onPress={continueAction.onPress} accessibilityRole="button" accessibilityLabel={continueAction.label} style={{ height: 48, marginTop: -6, alignItems: 'center', justifyContent: 'center' }}>
            <Typo size={16} weight={600}>
              {continueAction.label}
            </Typo>
          </Pressable>
        ) : null}
        <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', marginTop: -10 }}>
          {legal.map((l, i) => (
            <View key={l.label} style={{ flexDirection: 'row', alignItems: 'center' }}>
              {i > 0 ? (
                <Typo size={13} accessibilityElementsHidden importantForAccessibility="no">
                  ·
                </Typo>
              ) : null}
              <Pressable onPress={l.onPress} disabled={l.restore && restoreLoading} accessibilityRole={l.restore ? 'button' : 'link'} accessibilityLabel={l.label} style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', paddingHorizontal: 3 }}>
                <Typo size={13} style={{ textDecorationLine: 'underline' }}>
                  {l.label}
                </Typo>
              </Pressable>
            </View>
          ))}
        </View>
      </View>
  );
  return (
    <Canvas scroll head={head} flowTop={a9 ? 226 : 210} gap={0} flowBottom={16} reserveBottom={reserve} fixed={<At top={a9 ? 596 : 652} left={16} right={16}>{fixedBlock}</At>}>
      <NightCard gap={2} padding={0}>
        <View style={{ paddingVertical: 10, paddingHorizontal: 12, gap: 2 }}>
          {perks.map((p) => (
            <View key={p.key} accessible accessibilityLabel={p.text ? `${p.title}. ${p.text}` : p.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46 }}>
              <Verre name={p.objet} size={40} />
              <View style={{ flex: 1, gap: 1 }}>
                <Typo size={15} weight={700}>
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
        </View>
      </NightCard>
      {!member && timeline?.length ? (
        <View style={{ marginTop: 8 }}>
          <Timeline steps={timeline} label={timelineLabel} />
        </View>
      ) : null}
      {member ? (
        <View style={{ marginTop: 8 }}>
          <NightCard padding={14} gap={10}>
            <Typo size={19} weight={700}>
              {member.title}
            </Typo>
            <Typo size={15} color={kit.texte2}>
              {member.summary}
            </Typo>
            {member.manageLabel && member.onManage ? <CtaButton label={member.manageLabel} tone="outline" onPress={member.onManage} /> : null}
          </NightCard>
        </View>
      ) : offers?.length ? (
        <View accessibilityRole="radiogroup" accessibilityLabel={offersLabel} style={{ marginTop: timeline?.length ? 8 : 12, gap: 8 }}>
          {offers.map((o) => {
            const on = o.key === selected;
            return (
              <Pressable
                key={o.key}
                onPress={() => onSelect?.(o.key)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on, checked: on }}
                accessibilityLabel={o.accessibilityLabel}
                style={{
                  height: 72,
                  borderRadius: 28,
                  borderWidth: 2,
                  borderColor: on ? kit.jaune : kit.filetChamp,
                  backgroundColor: kit.carte,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 18,
                }}
              >
                <View style={{ gap: 2, flexShrink: 1 }}>
                  <Typo size={15} weight={700}>
                    {o.name}
                  </Typo>
                  {o.line ? (
                    <Typo size={13} color={o.lineHighlight ? kit.jaune : kit.texte2}>
                      {o.line}
                    </Typo>
                  ) : null}
                </View>
                <View style={{ gap: 2, alignItems: 'flex-end' }}>
                  <Typo size={20} weight="display" numberOfLines={1}>
                    {o.amount}
                  </Typo>
                  {o.sub ? (
                    <Typo size={13} color={kit.texte2}>
                      {o.sub}
                    </Typo>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {!member && moreLabel && onMore ? (
        <Pressable onPress={onMore} accessibilityRole="button" accessibilityLabel={moreLabel} style={{ marginTop: 2, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Typo size={14} weight={600} style={{ textDecorationLine: 'underline' }}>
            {moreLabel}
          </Typo>
        </Pressable>
      ) : null}
      {devNote ? (
        <Typo size={13} color={kit.texte2} center>
          {devNote}
        </Typo>
      ) : null}
    </Canvas>
  );
}
