import type { Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { View } from 'react-native';

import { At } from '../atoms/At';
import { Figure } from '../atoms/Figure';
import { Glow } from '../atoms/Glow';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { BackDisc, BottomBar, CtaButton, Segments, speciesRing } from '../molecules/NightKit';
import { Appear } from '../motion/Appear';
import { Canvas } from './Canvas';

export interface PortraitTemplateProps {
  onBack?: () => void;
  backLabel: string;
  segments: { done: number; total: number; label?: string };
  species: Species;
  petLabel: string;
  /** « Voilà ce que j'ai compris de toi ». */
  intro: string;
  /** La phrase du portrait (en capitales). */
  sentence: string;
  /** Les libellés des axes nets, en pastilles. */
  pills: readonly string[];
  /** « Encore flou : … », rien quand tout est net. */
  vague: { title: string; text: string } | null;
  confirmLabel: string;
  onConfirm: () => void;
  notQuiteLabel: string;
  onNotQuite: () => void;
}

/**
 * Le portrait (W-A4) : le minimoa, « Voilà ce que j'ai compris de toi », une phrase écrite à partir des axes nets de
 * la vision, leurs libellés en pastilles, la carte « Encore flou », « C'est moi » et « Pas tout à fait ».
 */
export function PortraitTemplate({ onBack, backLabel, segments, species, petLabel, intro, sentence, pills, vague, confirmLabel, onConfirm, notQuiteLabel, onNotQuite }: PortraitTemplateProps) {
  return (
    <Canvas>
      <Glow color={speciesRing[species]} size={560} top={-40} opacity={0.3} />
      {onBack ? <BackDisc onPress={onBack} accessibilityLabel={backLabel} /> : null}
      <Segments total={segments.total} done={segments.done} accessibilityLabel={segments.label} />
      <At top={112} center>
        <Figure species={species} w={120} h={155} animated accessibilityLabel={petLabel} />
      </At>
      <At top={284} left={24} right={24}>
        <Typo size={15} weight={600} color={kit.jaune} center>
          {intro}
        </Typo>
      </At>
      <At top={316} left={20} right={20}>
        <Appear delay={120} distance={10}>
          <Typo size={32} weight="display" upper center leading={0.98} accessibilityRole="header">
            {sentence}
          </Typo>
        </Appear>
      </At>
      {pills.length ? (
        <At top={486} left={16} right={16}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {pills.map((p) => (
              <View key={p} style={{ height: 36, paddingHorizontal: 14, borderRadius: 999, backgroundColor: kit.surface, justifyContent: 'center' }}>
                <Typo size={14} weight={600}>
                  {p}
                </Typo>
              </View>
            ))}
          </View>
        </At>
      ) : null}
      {vague ? (
        <At top={pills.length ? 590 : 486} left={16} right={16}>
          <View style={{ paddingVertical: 14, paddingHorizontal: 16, backgroundColor: kit.carte, borderWidth: 1, borderColor: kit.filetCarte, borderRadius: 28 }}>
            <Typo size={14} leading={1.45} color={kit.texte2}>
              <Typo size={14} weight={700}>
                {vague.title}
              </Typo>
              {` ${vague.text}`}
            </Typo>
          </View>
        </At>
      ) : null}
      <BottomBar gap={6}>
        <CtaButton label={confirmLabel} onPress={onConfirm} />
        <Pressable onPress={onNotQuite} accessibilityRole="button" accessibilityLabel={notQuiteLabel} style={{ height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Typo size={14} weight={600} style={{ textDecorationLine: 'underline' }}>
            {notQuiteLabel}
          </Typo>
        </Pressable>
      </BottomBar>
    </Canvas>
  );
}
