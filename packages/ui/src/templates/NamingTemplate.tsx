import type { BodyPose } from '../assets/pets';
import type { Species } from '@blowy/domain';
import { font, kit } from '@blowy/tokens';
import { type ReactNode, useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { At } from '../atoms/At';
import { Figure } from '../atoms/Figure';
import { Glow } from '../atoms/Glow';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { haptic } from '../lib/haptics';
import { useReducedMotion } from '../lib/motion';
import { BackDisc, BottomBar, CtaButton, Segments, speciesRing } from '../molecules/NightKit';
import { Canvas } from './Canvas';

/** La naissance (ms) : sorti de l'œuf en rebond, puis il cligne, puis il regarde ; le saut de joie à la validation. */
export const BIRTH = { out: 380, settle: 760, blink: 1150, blinkLen: 140, look: 1450, lookLen: 520, joy: 620 } as const;

export interface NamingTemplateProps {
  onBack?: () => void;
  backLabel: string;
  segments: { done: number; total: number; label?: string };
  species: Species;
  petLabel: string;
  title: string;
  text: string;
  nameLabel: string;
  name: string;
  placeholder: string;
  maxLength: number;
  onName: (v: string) => void;
  randomLabel: string;
  randomA11y: string;
  onRandom: () => void;
  ctaLabel: string;
  ctaDisabled?: boolean;
  /** Valider : il saute de joie, puis la suite. */
  onCta: () => void;
  footnote?: ReactNode;
  /** Film image par image : instant figé (ms) et, s'il y a lieu, l'instant de la validation. */
  scripted?: { at: number; joyAt?: number };
}

const backOut = (p: number): number => {
  'worklet';
  const c = 1.7;
  const x = p - 1;
  return 1 + (c + 1) * x * x * x + c * x * x;
};

/**
 * Il est là (W-A2b) : le minimoa sort de son œuf en rebond, cligne, regarde ; « Comment tu l'appelles ? », le champ du
 * petit nom et « Au hasard », « C'est <nom> » (il saute de joie). Une seule horloge ; « Réduire les animations » :
 * le minimoa est là, sans mouvement.
 */
export function NamingTemplate(props: NamingTemplateProps) {
  const { onBack, backLabel, segments, species, petLabel, title, text, nameLabel, name, placeholder, maxLength, onName, randomLabel, randomA11y, onRandom, ctaLabel, ctaDisabled, onCta, footnote, scripted } = props;
  const reduced = useReducedMotion();
  const clock = useSharedValue(scripted?.at ?? (reduced ? 10_000 : 0));
  const joy = useSharedValue(scripted?.joyAt ?? -1);
  const [joyNow, setJoyNow] = useState(false);
  const joyAt = scripted?.joyAt ?? -1;
  useEffect(() => {
    if (scripted) {
      clock.value = scripted.at;
      joy.value = scripted.joyAt ?? -1;
      return;
    }
    if (reduced) return;
    clock.value = withTiming(10 * 60_000, { duration: 10 * 60_000, easing: Easing.linear });
  }, [scripted, reduced, clock, joy]);

  // W-A2b : il reste dans sa coquille (il en sort la tête, cligne, regarde) ; le saut de joie à la validation.
  const pose: BodyPose = (scripted ? joyAt >= 0 && scripted.at >= joyAt : joyNow) ? 'joie' : 'eclosion';
  const heroStyle = useAnimatedStyle(() => {
    const c = clock.value;
    const p = Math.min(1, c / BIRTH.out);
    const settle = Math.min(1, Math.max(0, (c - BIRTH.out) / (BIRTH.settle - BIRTH.out)));
    const y = c < BIRTH.out ? 80 * (1 - backOut(p)) : -18 * Math.sin(Math.PI * settle) * (1 - settle);
    const bd = c - BIRTH.blink;
    const blink = bd >= 0 && bd < BIRTH.blinkLen ? Math.sin((Math.PI * bd) / BIRTH.blinkLen) : 0;
    const ld = c - BIRTH.look;
    const look = ld >= 0 && ld < BIRTH.lookLen ? Math.sin((Math.PI * ld) / BIRTH.lookLen) : 0;
    const jd = joy.value >= 0 ? c - joy.value : -1;
    const jump = jd >= 0 && jd < BIRTH.joy ? Math.sin((Math.PI * jd) / BIRTH.joy) : 0;
    return {
      opacity: Math.min(1, p * 2.5),
      transform: [{ translateY: y - 60 * jump }, { rotate: `${-6 * look}deg` }, { scale: c < BIRTH.out ? 0.6 + 0.4 * backOut(p) : 1 }, { scaleY: 1 - 0.07 * blink + 0.05 * jump }],
    };
  });

  const validate = () => {
    if (ctaDisabled) return;
    haptic('success');
    if (reduced) return onCta();
    joy.value = clock.value;
    setJoyNow(true);
    setTimeout(onCta, BIRTH.joy);
  };

  return (
    <Canvas>
      <Glow color={speciesRing[species]} size={620} top={60} opacity={0.36} />
      {onBack ? <BackDisc onPress={onBack} accessibilityLabel={backLabel} /> : null}
      <Segments total={segments.total} done={segments.done} accessibilityLabel={segments.label} />
      <At top={120} center>
        <Animated.View style={heroStyle}>
          <Figure species={species} pose={pose} w={300} h={312} accessibilityLabel={petLabel} />
        </Animated.View>
      </At>
      <At top={452} left={24} right={24} gap={8}>
        <Typo size={44} weight="display" upper center leading={0.98} accessibilityRole="header">
          {title}
        </Typo>
        <Typo size={16} color={kit.texte2} center>
          {text}
        </Typo>
      </At>
      <At top={562} left={16} right={16} gap={8}>
        <View style={{ paddingLeft: 4 }}>
          <Typo size={13} weight={600} color={kit.texte2}>
            {nameLabel}
          </Typo>
        </View>
        <View style={{ height: 56, borderRadius: 999, borderWidth: 1, borderColor: kit.filetTuile, backgroundColor: kit.carte, flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, gap: 8 }}>
          <TextInput
            value={name}
            onChangeText={onName}
            placeholder={placeholder}
            placeholderTextColor={kit.texte2}
            maxLength={maxLength}
            accessibilityLabel={nameLabel}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={validate}
            style={{ flex: 1, color: kit.blanc, fontSize: 18, fontFamily: font.bodyBold, height: 54 }}
          />
          <Pressable onPress={onRandom} accessibilityRole="button" accessibilityLabel={randomA11y} style={{ height: 44, justifyContent: 'center' }}>
            <View style={{ height: 40, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: kit.filetChamp, justifyContent: 'center' }}>
              <Typo size={14} weight={600}>
                {randomLabel}
              </Typo>
            </View>
          </Pressable>
        </View>
        {footnote}
      </At>
      <BottomBar>
        <CtaButton label={ctaLabel} onPress={validate} disabled={ctaDisabled} />
      </BottomBar>
    </Canvas>
  );
}
