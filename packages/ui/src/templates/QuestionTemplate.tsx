import type { Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { View } from 'react-native';

import { At } from '../atoms/At';
import { Figure } from '../atoms/Figure';
import { Glow } from '../atoms/Glow';
import { Typo } from '../atoms/Typo';
import { AnswerPill, BackDisc, CtaButton, Segments, speciesRing } from '../molecules/NightKit';
import { Appear } from '../motion/Appear';
import { Pulse } from '../motion/PopIn';
import { Canvas } from './Canvas';

export interface QuestionTemplateProps {
  onBack: () => void;
  backLabel: string;
  /** Croix au lieu de la flèche (séance du jour). */
  close?: boolean;
  segments: { done: number; total: number; label?: string };
  /** « 4 sur 12 », à droite sous la barre. */
  counter?: string;
  /** Le minimoa qui écoute (sur son halo). */
  species: Species;
  heroLabel?: string;
  /** La situation, en capitales. */
  question: string;
  /** Clé de la question : le titre et les réponses entrent en douceur à chaque nouvelle question. */
  questionKey: string;
  answers: readonly { key: string; label: string }[];
  selected: string | null;
  onSelect: (key: string) => void;
  /** En bas (« Il n’y a pas de bonne réponse. »). */
  note?: string;
  disabled?: boolean;
  /** Sous les réponses : un curseur (question servie en curseur), une bannière. */
  extra?: React.ReactNode;
  /**
   * W-A3 (test de vision) : la carte « Ta vision se précise » à 664 ; le minimoa plus petit (124 pt) à 108, le titre à
   * 286, les réponses à 430. `reactKey` : changer cette valeur fait réagir le minimoa (un battement).
   */
  card?: React.ReactNode;
  reactKey?: string | number;
  /** Bouton du bas, seulement quand le choix ne fait pas avancer seul (curseur, envoi raté). */
  action?: { label: string; onPress: () => void; loading?: boolean; disabled?: boolean } | null;
}

/**
 * Une question (W-A3 test de vision, W-B5 questions du jour) : retour, barre en segments, compteur, le minimoa de
 * 150 pt sur son halo, la situation en titre de 30 pt centré, les réponses en pilules pleine largeur (la choisie
 * cerclée de jaune), la mention en bas.
 */
export function QuestionTemplate({ onBack, backLabel, close, segments, counter, species, heroLabel, question, questionKey, answers, selected, onSelect, note, disabled, extra, action, card, reactKey }: QuestionTemplateProps) {
  if (card) {
    return (
      <Canvas>
        <Glow color={speciesRing[species]} size={420} top={60} opacity={0.3} />
        <BackDisc onPress={onBack} accessibilityLabel={backLabel} close={close} />
        <Segments total={segments.total} done={segments.done} accessibilityLabel={segments.label} />
        {counter ? (
          <At top={98} right={20}>
            <Typo size={13} weight={600} color={kit.texte2}>
              {counter}
            </Typo>
          </At>
        ) : null}
        <At top={108} center>
          <Pulse trigger={reactKey} active={reactKey !== undefined} beats={1} scale={1.1} delay={0}>
            <Figure species={species} w={124} h={160} animated accessibilityLabel={heroLabel} />
          </Pulse>
        </At>
        <At top={286} left={24} right={24}>
          <Appear key={questionKey} distance={10}>
            <Typo size={30} weight="display" upper center leading={1.05} accessibilityRole="header">
              {question}
            </Typo>
          </Appear>
        </At>
        <At top={430} left={16} right={16}>
          <Appear key={questionKey} distance={10} delay={60}>
            <View accessibilityRole="radiogroup" style={{ gap: 12 }}>
              {answers.map((a) => (
                <AnswerPill key={a.key} label={a.label} selected={selected === a.key} onPress={() => onSelect(a.key)} disabled={disabled} />
              ))}
            </View>
            {extra ? <View style={{ marginTop: 12, gap: 12 }}>{extra}</View> : null}
          </Appear>
        </At>
        <At top={664} left={16} right={16}>
          {card}
        </At>
        {note ? (
          <At bottom={28} left={24} right={24}>
            <Typo size={13} color={kit.texte2} center>
              {note}
            </Typo>
          </At>
        ) : null}
      </Canvas>
    );
  }
  return (
    <Canvas>
      <Glow color={speciesRing[species]} size={420} top={60} opacity={0.3} />
      <BackDisc onPress={onBack} accessibilityLabel={backLabel} close={close} />
      <Segments total={segments.total} done={segments.done} accessibilityLabel={segments.label} />
      {counter ? (
        <At top={98} right={20}>
          <Typo size={13} weight={600} color={kit.texte2}>
            {counter}
          </Typo>
        </At>
      ) : null}
      <At top={118} center>
        <Figure species={species} w={150} h={193} animated accessibilityLabel={heroLabel} />
      </At>
      <At top={330} left={16} right={16}>
        <Appear key={questionKey} distance={10}>
          <View style={{ paddingHorizontal: 8 }}>
            <Typo size={30} weight="display" upper center leading={1.05} accessibilityRole="header">
              {question}
            </Typo>
          </View>
          <View accessibilityRole="radiogroup" style={{ marginTop: 62, gap: 12 }}>
            {answers.map((a) => (
              <AnswerPill key={a.key} label={a.label} selected={selected === a.key} onPress={() => onSelect(a.key)} disabled={disabled} />
            ))}
          </View>
          {extra ? <View style={{ marginTop: 12, gap: 12 }}>{extra}</View> : null}
        </Appear>
      </At>
      {action ? (
        <At bottom={34} left={16} right={16}>
          <CtaButton label={action.label} onPress={action.onPress} loading={action.loading} disabled={action.disabled} />
        </At>
      ) : note ? (
        <At bottom={40} left={24} right={24}>
          <Typo size={13} color={kit.texte2} center>
            {note}
          </Typo>
        </At>
      ) : null}
    </Canvas>
  );
}
