import type { Outfit, Species } from '@blowy/domain';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { BodyPose, PetPose } from '../assets/pets';
import type { VerreName } from '../assets/verre';
import { At } from '../atoms/At';
import { Figure } from '../atoms/Figure';
import { Glow } from '../atoms/Glow';
import { Pressable } from '../atoms/Pressable';
import { CareDisc, CareTile, NightCard, NightGauge, NightHeader, SayBubble, speciesRing } from '../molecules/NightKit';
import { Appear } from '../motion/Appear';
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
  pose?: PetPose | BodyPose;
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
export function HomeNightTemplate({ mode, kicker, name, chip, species, outfit, pose, heroLabel, onHeroPress, bubble, bubbleKey, cares, gauges, children }: HomeNightTemplateProps) {
  const care = mode === 'care';
  const hero = care ? <Figure species={species} outfit={outfit} pose={pose} crop="reaction" w={330} h={318} animated /> : <Figure species={species} outfit={outfit} pose={pose} w={300} h={386} animated />;
  const head = (
    <>
      <Glow color={speciesRing[species]} size={560} top={care ? 110 : 120} opacity={care ? 0.4 : 0.42} />
      <At top={care ? 128 : 150} center>
        <Pressable onPress={onHeroPress} disabled={!onHeroPress} scaleTo={0.97} accessibilityRole="button" accessibilityLabel={heroLabel}>
          {hero}
        </Pressable>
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

