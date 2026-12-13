import type { Outfit, Species } from '@blowy/domain';
import { useEffect } from 'react';
import { View } from 'react-native';

import { Icon } from '../atoms/Icon';
import { DressedPet, dressedHeadroom } from '../atoms/DressedPet';
import { RENDER_RATIO } from '../assets/pets';
import { announce } from '../lib/a11y';
import { Halo } from '../atoms/Halo';
import { Title } from '../atoms/Title';
import { Text } from '../atoms/Text';
import { ICON_NAMES, type IconName } from '../assets/pets';
import { AnswerSlider, type AnswerSliderProps } from '../molecules/AnswerSlider';
import { AnimatedMascot } from '../molecules/AnimatedMascot';
import { AnswerRow } from '../molecules/AnswerRow';
import { Appear } from '../motion/Appear';
import { PopIn } from '../motion/PopIn';
import type { MascotMoment, MascotSource } from '../motion/mascot';
import { color, themed } from '../theme';

export interface SeanceOption {
  id: string;
  label: string;
  /** Emoji, ou nom d'une illustration de l'app ; inconnu : rien. */
  icon: string;
}

export interface SeanceQuestionProps {
  /** Au-dessus (« Ton chemin · ta façon de vivre »). */
  /** Sur-titre facultatif (la maquette n'en met plus : la question suffit). */
  kicker?: string | null;
  /** La question, dite par le minimoa dans sa bulle. */
  text: string;
  pet: { species: Species; outfit?: Outfit | null; name: string; id?: string };
  format: 'choice' | 'slider';
  options: readonly SeanceOption[];
  picked: string | null;
  onPick: (optionId: string) => void;
  /** Curseur : réglages de la piste (bouts, valeur, lecture). */
  slider?: Omit<AnswerSliderProps, 'low' | 'high'> | null;
  /** Réaction du minimoa à la réponse (texte du serveur), dans sa bulle à côté de lui. */
  reaction?: string | null;
  /** Change à chaque réponse : la réaction se réécrit. */
  reactKey?: number;
  /** Clé de la question (rejoue l'entrée des réponses). */
  questionKey: string;
  /** Sous la bulle, en petit (l'intro du minimoa avant la première question). */
  note?: string | null;
  /** Minimoa animé réglé par l'API (à la place du petit minimoa) ; absent : affichage habituel. */
  mascot?: MascotSource | null;
  /** Moment joué à chaque nouvelle `mascotKey` (réfléchir à l'arrivée d'une question, rire à une réponse). */
  mascotMoment?: MascotMoment | null;
  mascotKey?: number;
  /** Sous les réponses, centré en petit (W-B5 : « Question 2 sur 3 · chaque réponse précise ta vision »). */
  footnote?: string | null;
  /** Couleur du halo derrière le minimoa (`speciesHalo`). */
  halo?: string;
}

/** Une icône d'option : une illustration de l'app si le nom est connu, sinon l'emoji tel quel. */
export const optionIcon = (icon: string): { emoji?: string; icon?: IconName } =>
  (ICON_NAMES as readonly string[]).includes(icon) ? { icon: icon as IconName } : /[^\x20-\x7e]/.test(icon) ? { emoji: icon } : {};

/**
 * Une question de la séance (V7-Seance) : la question en 22 pt sur une zone fixe de deux lignes (elle grandit avec la
 * taille du texte), une ligne en petit sous la première, le minimoa (96 pt, il respire) et sa réaction dans une bulle,
 * puis les réponses : des cartes de 64 pt (picto, libellé, rond) ou un curseur entre deux bouts écrits dessous.
 * Les réponses entrent en cascade (coupée par « Réduire les animations »).
 */
/** Largeur du minimoa de la séance (W-B5 : 150 pt, centré sur son halo). */
const HOST = 150;

export function SeanceQuestion({ kicker, text, pet, format, options, picked, onPick, slider, reaction, reactKey, questionKey, note, mascot, mascotMoment, mascotKey, footnote, halo }: SeanceQuestionProps) {
  const low = options[0];
  const high = options[options.length - 1];
  // Le couvre-chef (et la respiration) dépassent au-dessus de la toile : leur place est réservée, rien ne couvre la ligne d'au-dessus.
  const room = dressedHeadroom(pet.species, pet.outfit ?? null, HOST, 'joie', true);
  // VoiceOver lit la réaction du minimoa à chaque réponse.
  useEffect(() => {
    if (reaction) announce(reaction);
  }, [reaction, reactKey]);
  return (
    <View style={styles.wrap}>
      <View style={styles.host}>
        {halo ? <Halo color={halo} strength={0.3} cy={0.4} r={0.5} style={styles.halo} /> : null}
        <View style={{ paddingTop: room }}>
          <AnimatedMascot
            source={mascot}
            size={HOST}
            moment={mascotMoment}
            momentKey={mascotKey}
            accessibilityLabel={pet.name}
            fallback={<DressedPet species={pet.species} outfit={pet.outfit ?? null} pose="joie" size={HOST} animated />}
          />
        </View>
      </View>
      {/* La réaction du minimoa, en pastille jaune sous lui ; sa place est gardée (rien ne saute). */}
      <View style={styles.bubbleSlot}>
        {reaction ? (
          <PopIn key={reactKey} from={0.9}>
            <View style={styles.bubble}>
              <Text variant="bodyHeavy" size={16} center color={color.dark} style={styles.bubbleText}>
                {reaction}
              </Text>
            </View>
          </PopIn>
        ) : null}
      </View>
      {kicker ? (
        <Text variant="label" muted center>
          {kicker}
        </Text>
      ) : null}
      <Appear key={`q:${questionKey}`} replay={questionKey} distance={10} duration={220}>
        <Title text={text.toLocaleUpperCase()} variant="h2" size={40} center numberOfLines={4} style={styles.question} />
      </Appear>
      {note ? (
        <Text size={13} muted center style={styles.note}>
          {note}
        </Text>
      ) : null}
      <Appear key={questionKey} replay={questionKey} delay={120} style={styles.answers}>
        {format === 'slider' && slider && low && high ? (
          <AnswerSlider {...slider} low={{ label: low.label }} high={{ label: high.label }} />
        ) : (
          options.map((o) => {
            const look = optionIcon(o.icon);
            return (
              <AnswerRow
                key={o.id}
                label={o.label}
                icon={look.icon ? <Icon name={look.icon} size={28} /> : look.emoji ? <Text size={22} accessible={false}>{look.emoji}</Text> : null}
                selected={picked === o.id}
                onPress={() => onPick(o.id)}
              />
            );
          })
        )}
      </Appear>
      {footnote ? (
        <Text size={13} muted center style={styles.footnote}>
          {footnote}
        </Text>
      ) : null}
    </View>
  );
}

const styles = themed(() => ({
  wrap: { gap: 12, paddingTop: 4 },
  question: { lineHeight: 32 },
  note: { lineHeight: 17 },
  // Le minimoa en pied (toile 900 × 1000), centré ; ses pieds ne sont jamais rognés ; la réaction en pastille jaune dessous.
  host: { alignItems: 'center', minHeight: Math.round(HOST / RENDER_RATIO) },
  halo: { position: 'absolute', left: -140, right: -140, top: -150, bottom: -150 },
  bubbleSlot: { minHeight: 38, alignItems: 'center', marginTop: -8 },
  bubble: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 14, backgroundColor: color.accent },
  bubbleText: { lineHeight: 20 },
  answers: { gap: 12, marginTop: 4 },
  footnote: { marginTop: 4 },
}));
