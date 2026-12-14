import type { Outfit, Species } from '@blowy/domain';
import { type ReactNode, useEffect, useRef } from 'react';
import { View } from 'react-native';

import type { CareProp } from '../assets/misc';
import type { BodyPose, PetPose } from '../assets/pets';
import type { VerreName } from '../assets/verre';
import { At } from '../atoms/At';
import { Glow } from '../atoms/Glow';
import { CareDisc, CareTile, NightCard, NightGauge, NightHeader, SayBubble, speciesRing } from '../molecules/NightKit';
import { Appear } from '../motion/Appear';
import { PetActor, type PetActorHandle, type PetActorReaction } from '../motion/pets/PetActor';
import { Canvas } from './Canvas';

export interface HomeCare {
  key: string;
  icon: VerreName;
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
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

export function HomeNightTemplate({ mode, kicker, name, chip, species, outfit, pose, reaction, reactionKey = 0, reactionItem, seed, heroLabel, onHeroPress, bubble, bubbleKey, cares, gauges, children }: HomeNightTemplateProps) {
  const care = mode === 'care';
  const actor = useRef<PetActorHandle>(null);
  // Chaque nouvelle réaction (même identique) rejoue sa chorégraphie : objet du soin, croc, balle, sieste, câlin.
  const played = useRef(reactionKey);
  useEffect(() => {
    if (!reaction || played.current === reactionKey) return;
    played.current = reactionKey;
    actor.current?.react(reaction, reactionItem);
    // `reactionItem` accompagne la réaction : lu avec elle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reaction, reactionKey]);
  const hero = (
    <PetActor
      ref={actor}
      species={species}
      outfit={outfit}
      size={HERO}
      mood={pose}
      body
      seed={seed}
      onTouch={(t) => {
        if (t === 'tap' || t === 'double') onHeroPress?.();
      }}
      accessibilityLabel={heroLabel}
    />
  );
  const head = (
    <>
      <Glow color={speciesRing[species]} size={560} top={care ? 110 : 120} opacity={care ? 0.4 : 0.42} />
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
              <CareTile key={c.key} icon={c.icon} label={c.label} accessibilityLabel={c.accessibilityLabel} onPress={c.onPress} selected={c.selected} disabled={c.disabled} />
            ))}
          </At>
        </>
      ) : (
        <At top={562} left={20} right={20} style={{ flexDirection: 'row', justifyContent: 'center', gap: 14 }}>
          {cares.map((c) => (
            <CareDisc key={c.key} icon={c.icon} accessibilityLabel={c.accessibilityLabel} onPress={c.onPress} disabled={c.disabled} />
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

