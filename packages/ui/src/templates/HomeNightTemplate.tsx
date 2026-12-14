import type { Outfit, Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { type ReactNode, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { type CareProp, propImage } from '../assets/misc';
import type { BodyPose, PetPose } from '../assets/pets';
import type { VerreName } from '../assets/verre';
import { At } from '../atoms/At';
import { Verre } from '../atoms/Verre';
import { ease, fadeTo, useReducedMotion } from '../lib/motion';
import { CareButton } from '../molecules/CareButton';
import { usePetLure } from '../motion/pets/lure';
import { Glow } from '../atoms/Glow';
import { NightCard, NightGauge, NightHeader, SayBubble, speciesRing } from '../molecules/NightKit';
import { Appear } from '../motion/Appear';
import { PetActor, type PetActorHandle, type PetActorReaction, type PetTouch } from '../motion/pets/PetActor';
import { motion } from '../theme';
import { Canvas } from './Canvas';

export interface HomeCare {
  key: string;
  icon: VerreName;
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
  /** Il n'en veut pas maintenant (besoin comblé) : estompé ; un appui le fait « non de la tête » (`onRefused`). */
  refused?: boolean;
  refusedLabel?: string;
  onRefused?: () => void;
  /** L'objet réel porté quand on glisse ce soin jusqu'au minimoa (cookie, pelote, coussin). */
  carry?: CareProp | null;
}

export interface HomeNightTemplateProps {
  /** `home` : W-Accueil (trois disques) ; `care` : W-Soin, juste après un soin (jauges et quatre tuiles). */
  mode: 'home' | 'care';
  kicker: string;
  name: string;
  /** À droite du nom : la série (accueil) ou le gain du soin (« + 10 »). */
  chip?: ReactNode;
  species: Species;
  outfit?: Outfit | null;
  /** Pose de repos (forme d'évolution, `dodo` endormi) : les soins se jouent par-dessus (`reaction`). */
  pose?: PetPose | BodyPose;
  /**
   * Le geste à jouer (il croque le cookie, joue à la balle, s'endort, rit au câlin, fait non…) ; chaque nouvelle
   * `reactionKey` le rejoue, même identique. `reactionItem` : l'objet du soin qu'il tient.
   */
  reaction?: PetActorReaction | null;
  reactionKey?: number;
  reactionItem?: CareProp | null;
  /** Graine du hasard de sa vie au repos (l'id du minimoa). */
  seed?: string;
  /** Il s'endort seul après ce délai sans toucher (ms) ; `null` : jamais (`petSleep`). Il se réveille au toucher. */
  sleepAfter?: number | null;
  onSleepChange?: (asleep: boolean) => void;
  heroLabel: string;
  onHeroPress?: () => void;
  bubble?: string | null;
  /** Clé de la bulle : elle entre en douceur à chaque nouvelle phrase. */
  bubbleKey?: string | number;
  cares: readonly HomeCare[];
  gauges?: readonly { key: string; label: string; value: number; percent: string; tint: string }[];
  /** Sous les soins, dans le défilement : la carte des questions du jour, « J’ai quelqu’un pour toi ». */
  children?: ReactNode;
}

/**
 * L'accueil (W-Accueil) et son état juste après un soin (W-Soin), au point près : « Ton minimoa » / NINO et la
 * pastille à droite, le minimoa de 300 pt sur son halo, la bulle jaune droite, trois disques de soin ; après un soin,
 * le minimoa dans la pose du geste, la carte des trois jauges et quatre tuiles de verre (la dernière cerclée).
 */
/** Largeur de la toile du minimoa (hauteur = largeur / 0,9) : la même à l'accueil et pendant le soin, pour qu'il ne
 * soit jamais remonté (sa chorégraphie continue d'un état à l'autre). */
const HERO = 300;

export function HomeNightTemplate({ mode, kicker, name, chip, species, outfit, pose, reaction, reactionKey = 0, reactionItem, seed, sleepAfter = null, onSleepChange, heroLabel, onHeroPress, bubble, bubbleKey, cares, gauges, children }: HomeNightTemplateProps) {
  const care = mode === 'care';
  const actor = useRef<PetActorHandle>(null);
  const reduced = useReducedMotion();
  // Glisser un soin jusqu'au minimoa (il le suit des yeux, ouvre la bouche, le prend) : le lien entre les deux.
  const lure = usePetLure();
  // La sieste baisse la lumière de la scène (comme avant).
  const dim = useSharedValue(0);
  // Chaque nouvelle réaction (même identique) rejoue sa chorégraphie : objet du soin, croc, pelote, sieste, câlin.
  const played = useRef(reactionKey);
  useEffect(() => {
    if (!reaction || played.current === reactionKey) return;
    played.current = reactionKey;
    actor.current?.react(reaction, reactionItem);
    if (reaction === 'nap') {
      dim.value = reduced
        ? withSequence(fadeTo(0.4, motion.base), withDelay(2200, fadeTo(0, motion.base)))
        : withSequence(withTiming(0.46, { duration: 520, easing: ease.inOut }), withDelay(2000, withTiming(0, { duration: 650, easing: ease.inOut })));
    }
    // `reactionItem` accompagne la réaction : lu avec elle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reaction, reactionKey]);
  const night = useAnimatedStyle(() => ({ opacity: dim.value }));
  const onTouch = (t: PetTouch) => {
    if (t === 'tap') onHeroPress?.();
  };
  const hero = (
    <View ref={lure.target} collapsable={false} style={{ width: HERO, height: Math.round(HERO / 0.9) }}>
      <PetActor
        ref={actor}
        species={species}
        outfit={outfit}
        size={HERO}
        mood={pose}
        body
        seed={seed}
        grabbable
        lure={lure}
        sleepAfter={sleepAfter}
        onSleepChange={onSleepChange}
        onTouch={onTouch}
        accessibilityLabel={heroLabel}
      />
    </View>
  );
  const carried = (c: HomeCare, px: number) => (c.carry ? <Image source={propImage(c.carry)} contentFit="contain" style={{ width: px, height: px }} /> : undefined);
  const head = (
    <>
      <Glow color={speciesRing[species]} size={560} top={care ? 110 : 120} opacity={care ? 0.4 : 0.42} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: kit.fond }, night]} />
      <At top={care ? 108 : 150} center>
        {hero}
      </At>
      {bubble ? (
        <At top={care ? 446 : 500} left={16} right={16} style={{ alignItems: 'center' }}>
          <Appear key={String(bubbleKey ?? bubble)} distance={6}>
            <SayBubble text={bubble} />
          </Appear>
        </At>
      ) : null}
      {care ? (
        <>
          <At top={500} left={16} right={16}>
            <NightCard style={{ flexDirection: 'row', gap: 14 }}>
              {(gauges ?? []).map((g) => (
                <NightGauge key={g.key} label={g.label} value={g.value} percent={g.percent} tint={g.tint} />
              ))}
            </NightCard>
          </At>
          <At top={580} left={16} right={16} style={{ flexDirection: 'row', gap: 10 }}>
            {cares.map((c) => (
              <CareButton
                key={c.key}
                tile
                size={48}
                label={c.label}
                icon={<Verre name={c.icon} size={48} />}
                carry={carried(c, 40)}
                onPress={c.onPress}
                refused={c.refused}
                refusedLabel={c.refusedLabel}
                onRefusedPress={c.onRefused}
                disabled={c.disabled}
                selected={c.selected}
                lure={lure}
                accessibilityHint={c.accessibilityLabel}
              />
            ))}
          </At>
        </>
      ) : (
        <At top={562} left={20} right={20} style={{ flexDirection: 'row', justifyContent: 'center', gap: 14 }}>
          {cares.map((c) => (
            <CareButton
              key={c.key}
              raised
              hideLabel
              size={76}
              label={c.accessibilityLabel}
              icon={<Verre name={c.icon} size={54} />}
              carry={carried(c, 48)}
              onPress={c.onPress}
              refused={c.refused}
              refusedLabel={c.refusedLabel}
              onRefusedPress={c.onRefused}
              disabled={c.disabled}
              lure={lure}
              style={{ flexGrow: 0, flexShrink: 0, flexBasis: 76, width: 76 }}
            />
          ))}
        </At>
      )}
      {/* L'en-tête par-dessus : l'étoile du gain d'un soin (« + 10 ») vole du minimoa vers sa pastille. */}
      <NightHeader kicker={kicker} title={name} size={40} right={chip} />
    </>
  );
  return (
    <Canvas scroll head={head} flowTop={care ? 780 : 656} gap={12}>
      {/* W-Soin : rien sous les tuiles pendant le soin. */}
      {care ? null : <View style={{ gap: 12 }}>{children}</View>}
    </Canvas>
  );
}

