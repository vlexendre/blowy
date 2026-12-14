import { POSTER_FROM } from '@blowy/tokens';
import type { ObjetName } from '../assets/objets';
import { Objet } from '../atoms/Objet';
import { Verre } from '../atoms/Verre';
import type { VerreName } from '../assets/verre';
import type { Mood } from '@blowy/domain';
import { Image } from 'expo-image';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { type CareProp, PROP_RATIO, propImage } from '../assets/misc';
import { type BodyPose, type PetPose } from '../assets/pets';
import { SCENE_GROUND, SCENE_SPEECH, sceneLayout } from '../assets/scene';
import { Button } from '../atoms/Button';
import { Chip } from '../atoms/Chip';
import { Glyph } from '../atoms/Glyph';
import { Text } from '../atoms/Text';
import { Appear } from '../motion/Appear';
import { Panel } from '../atoms/Panel';
import { fitTitleSize, Title, titleWidthEm } from '../atoms/Title';
import { Pressable } from '../atoms/Pressable';
import { announce } from '../lib/a11y';
import { ease, fadeTo, useReducedMotion } from '../lib/motion';
import { SpeechBubble } from '../molecules/SpeechBubble';
import type { PetLure } from '../motion/pets/lure';
import { PetActor, type PetActorHandle, type PetActorReaction, type PetTouch } from '../motion/pets/PetActor';
import { alpha, color, type GradientName, motion, radius, shadow, speciesGradient, theme, themed } from '../theme';
import type { PetLook, TitleContent } from '../types';

/** Réaction jouée par le pet : les quatre soins, plus `joy`, `no` (refus), `wave`, `surprise`. */
export type PetReaction = PetActorReaction;

/** Place laissée à droite du prénom : la pastille « Garde-robe » entière, ou sa couronne seule (44 + marges). */
const NAME_RIGHT = 150;
const NAME_RIGHT_ICON = 70;
/** Le prénom ne descend pas sous ce corps : au-delà, il passe à la ligne. */
const NAME_MIN = 44;

export interface PetStageAction {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  /** Objet réel devant le libellé (§9.16 : cintre pour la garde-robe). */
  objet?: ObjetName;
  /** Objet de verre devant le libellé (la couronne pour la garde-robe) ; prioritaire sur `objet`. */
  verre?: VerreName;
  /** Seulement l'objet, sans libellé (pastille ronde de 44) : le libellé reste lu par VoiceOver. */
  iconOnly?: boolean;
}

/**
 * Le pet peut s'endormir au repos (`after`, de `petSleep` : jamais les premières 24 h ni la nuit). Endormi, l'écran le
 * dit ; les soins restent là (un soin le réveille) ; sans soins, un bouton blanc « Le réveiller » (`wakeLabel`) ; le
 * toucher le réveille aussi.
 * `onSleepChange` prévient l'écran (puce d'humeur, bulle « Zzz… » hors du panneau).
 */
export interface PetStageSleep {
  /** Délai sans toucher avant qu'il s'endorme (ms) ; `null` : jamais. */
  after: number | null;
  /** Bouton à la place des soins (« Le réveiller »). */
  wakeLabel: string;
  wakeA11y?: string;
  onSleepChange?: (asleep: boolean) => void;
}

export interface PetStageProps {
  /** Le pet (`Pet` du contrat accepté tel quel : nom, espèce, tenue). */
  pet: PetLook & { id?: string };
  /** Titre ; défaut le nom du pet. */
  title?: TitleContent;
  /** Taille de maquette du titre (`displaySize`) ; à partir de `POSTER_FROM`, une affiche (nom du minimoa, 800). Défaut 66 (40 px). */
  titleSize?: number;
  /** Puce d'humeur sous le nom (« En pleine forme », « Fait la sieste »), inclinée, sur fond sombre. */
  moodLabel?: string;
  /** Ce que dit le pet (bulle sombre dans le panneau) ; chaque nouvelle phrase s'écrit mot à mot. */
  speech?: string;
  /**
   * Scène : les phrases qui restent affichées dans la bulle (pas les réactions passagères). Mesurées une fois, chacune
   * entière ; la plus contraignante fixe la taille du minimoa pour la tenue : elle ne saute jamais d'une phrase à l'autre.
   */
  speechSamples?: readonly string[];
  /** Sommeil au repos, avec son réveil visible. Absent : il ne s'endort jamais. */
  sleep?: PetStageSleep | null;
  /** Bouton blanc en haut à droite (« Garde-robe »), 44 pt, sans pastille. */
  action?: PetStageAction;
  /**
   * Réaction à jouer : `feed` (une fraise tombe, il croque), `play` (une balle rebondit, il saute après),
   * `nap` (la lumière baisse, des « z » montent), `cuddle` (cœurs), et `joy`, `no`, `wave`, `surprise`.
   */
  reaction?: PetReaction | null;
  /** À incrémenter pour rejouer la même réaction. */
  reactionKey?: number;
  /** Objet du soin joué (la nourriture, le jouet glissé jusqu'au pet) : tenu dans la pose `mange` / `joue`. */
  reactionItem?: CareProp | null;
  /** Pose de repos du pet (forme d'évolution en pied) ; défaut `neutre`. */
  mood?: Mood | PetPose | BodyPose;
  /**
   * Petit habitat, flou d'arrière-plan : tapis sous le pet, plante et lampe de part et d'autre, cadre au mur, veilleuse la nuit. Absent : rien (petits écrans).
   */
  habitat?: { night?: boolean } | null;
  /** Panneau ; défaut celui de l'espèce. */
  gradient?: GradientName;
  /** Largeur du pet. Défaut 236. */
  petSize?: number;
  /** Hauteur du panneau. Défaut 318. */
  height?: number;
  /** On peut attraper le pet et le lancer (il revient en rebondissant). Défaut vrai. */
  grabbable?: boolean;
  /** Tap sur le pet (après sa réaction). */
  onPetPress?: () => void;
  /** Tout geste sur le pet (tap, double tap, câlin, attrapé, lancé). */
  onPetTouch?: (touch: PetTouch) => void;
  petLabel?: string;
  /** Soin porté vers le pet (`usePetLure`, partagé avec `CareBar`) : le pet le suit des yeux et ouvre la bouche quand il approche. */
  lure?: PetLure;
  /** En bas à gauche du panneau : la pastille des soins (`CareBar compact`, V6-GAccueil `.soins`). Cachée pendant qu'il dort. */
  care?: ReactNode;
  /**
   * Scène V7 (V7-Accueil) : rien d'incliné ; le nom en affiche et l'humeur en simple texte en haut à gauche,
   * « Garde-robe » (encre, 44 pt) en haut à droite, la bulle d'encre dessous ; le minimoa centré, posé au sol ; les
   * soins (`care`, `CareBar row`) en rangée centrée à cheval sur le bas de la scène, « Le réveiller » à leur place en
   * sieste. `straddle` : ce qui dépasse sous la scène (moitié des disques et libellés).
   */
  scene?: { straddle: number; careSize: number } | null;
  style?: StyleProp<ViewStyle>;
}

/**
 * Panneau du minimoa (V6-GAccueil `.panneau`) : nom en capitales (police des titres), puce d'humeur inclinée, bouton
 * blanc « Garde-robe », le pet vivant (`PetActor`) en bas à droite qui réagit aux soins et au toucher, les soins en bas
 * à gauche. Aucun jaune. Endormi : « Le réveiller » (blanc) à la place des soins. Attrapé, le pet sort du panneau (il
 * passe au premier plan le temps du geste).
 */
export function PetStage({
  pet,
  title,
  titleSize = 66,
  moodLabel,
  speech,
  speechSamples,
  sleep,
  action,
  reaction,
  reactionKey = 0,
  reactionItem,
  mood,
  habitat,
  gradient,
  petSize = 236,
  height = 318,
  grabbable = true,
  onPetPress,
  onPetTouch,
  petLabel,
  lure,
  care,
  scene,
  style,
}: PetStageProps) {
  const reduced = useReducedMotion();
  const actor = useRef<PetActorHandle>(null);
  const [lifted, setLifted] = useState(false);
  const [asleep, setAsleep] = useState(false);
  const dozing = asleep && !!sleep;
  const dim = useSharedValue(0);
  const onSleep = sleep?.onSleepChange;
  const sleepChange = (on: boolean) => {
    setAsleep(on);
    onSleep?.(on);
  };

  // Chaque nouvelle réaction (même identique) rejoue la chorégraphie ; la sieste baisse la lumière.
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
  }, [reaction, reactionKey, reduced, dim]);
  const night = useAnimatedStyle(() => ({ opacity: dim.value }));
  // VoiceOver lit la bulle de la scène quand sa phrase change (`accessibilityLiveRegion` ne vaut que sur Android) ;
  // pas au premier affichage : la bulle se lit alors dans l'ordre de l'écran.
  const lastSpeech = useRef(speech);
  useEffect(() => {
    if (lastSpeech.current === speech) return;
    lastSpeech.current = speech;
    if (scene && speech) announce(speech);
  }, [scene, speech]);

  // Scène V7 : la bulle s'adapte au couvre-chef (mesurée par une copie invisible, à sa place habituelle).
  const [sceneWidth, setSceneWidth] = useState(0);
  const [bubbleSize, setBubbleSize] = useState<{ speech: string; width: number; height: number } | null>(null);
  const measured = speech && bubbleSize?.speech === speech ? bubbleSize : null;
  // Les phrases possibles, mesurées une fois à la place habituelle de la bulle : la plus large et la plus haute.
  const samplesKey = (speechSamples ?? []).join('\u0000');
  const [sampleSizes, setSampleSizes] = useState<{ key: string; sizes: Record<number, { width: number; height: number }> }>({ key: samplesKey, sizes: {} });
  const sizes = sampleSizes.key === samplesKey ? sampleSizes.sizes : {};
  const sampleList = Object.values(sizes);
  const measuredSamples = speechSamples && speechSamples.length > 0 && sampleList.length === speechSamples.length ? sampleList : null;
  // Avec des phrases à mesurer, la scène attend les phrases mesurées avant de poser le minimoa (taille fixée une fois).
  const waiting = !!scene && !!speechSamples && speechSamples.length > 0 && measuredSamples === null;
  const layout = scene
    ? sceneLayout({ width: sceneWidth, height, species: pet.species, outfit: pet.outfit, pose: mood, max: petSize, bubble: measured, stableSamples: measuredSamples })
    : null;
  const shownSize = layout?.petSize ?? petSize;

  const petNode = (
    <View ref={lure?.target} collapsable={false} style={{ width: shownSize, height: Math.round(shownSize / 0.9) }}>
      <PetActor
        ref={actor}
        species={pet.species}
        outfit={pet.outfit}
        mood={mood}
        size={shownSize}
        seed={pet.id ?? pet.name}
        grabbable={grabbable}
        onGrabChange={setLifted}
        lure={lure}
        sleepAfter={sleep?.after ?? null}
        onSleepChange={sleepChange}
        onTouch={(t) => {
          onPetTouch?.(t);
          if (t === 'tap') onPetPress?.();
        }}
        accessibilityLabel={petLabel ?? pet.name}
      />
    </View>
  );
  // Le prénom en entier, jamais coupé de « … » : il rapetisse pour tenir sur une ligne (jusqu'à 44), sinon il passe
  // sur deux lignes. Place : la largeur de la scène moins la marge et la pastille de la garde-robe.
  const name = title ?? pet.name.toUpperCase();
  const nameRoom = sceneWidth > 0 ? sceneWidth - 16 - (action?.iconOnly ? NAME_RIGHT_ICON : NAME_RIGHT) : 0;
  const nameSize = nameRoom > 0 ? fitTitleSize(name, titleSize, nameRoom, NAME_MIN) : titleSize;
  const nameWraps = nameRoom > 0 && titleWidthEm(name) * nameSize > nameRoom;
  const nameNode = <Title text={name} variant={nameSize >= POSTER_FROM ? 'hero' : 'h1'} size={nameSize} numberOfLines={nameWraps ? 3 : 1} />;

  if (scene) {
    // Le minimoa est centré sur son image utile (centre à 46,5 % de la largeur du dessin), posé à 10,5 % du bas.
    return (
      <View style={[{ height: height + scene.straddle }, lifted && styles.lifted, style]}>
        <View style={{ height }} onLayout={(e) => setSceneWidth(e.nativeEvent.layout.width)}>
          <Panel gradient={gradient ?? speciesGradient[pet.species]} radius={radius.scene} padding="none" overflow={lifted} style={styles.fill}>
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.nightScene, night]} />
            {/* Les dessins sont centrés sur leur toile (centre utile à 50 % ± 0,4 %) : la toile centrée centre le minimoa. */}
            {/* Tant que les phrases possibles ne sont pas mesurées (une image), le minimoa attend : sa taille ne saute pas. */}
            <View
              style={[styles.petCentered, { bottom: Math.round(height * (1 - SCENE_GROUND)), marginLeft: -shownSize / 2 }, waiting ? styles.measure : null]}
              pointerEvents="box-none"
            >
              {petNode}
            </View>
            <View style={[styles.sceneName, { right: action?.iconOnly ? NAME_RIGHT_ICON : NAME_RIGHT }]} pointerEvents="box-none">
              {nameNode}
              {moodLabel ? (
                <Text size={15} color={color.mute} numberOfLines={1} style={styles.moodText}>
                  {moodLabel}
                </Text>
              ) : null}
            </View>
            {action?.iconOnly ? (
              <Pressable onPress={action.onPress} accessibilityRole="button" accessibilityLabel={action.accessibilityLabel ?? action.label} hitSlop={8} scaleTo={0.92} style={styles.sceneCrown}>
                {action.verre ? <Verre name={action.verre} size={28} /> : <Glyph name="hanger" size={20} color={color.pure} />}
              </Pressable>
            ) : action ? (
              <Button
                label={action.label}
                onPress={action.onPress}
                accessibilityLabel={action.accessibilityLabel}
                variant="onScene"
                size="sm"
                labelSize={15}
                icon={action.verre ? <Verre name={action.verre} size={26} /> : <Glyph name="hanger" size={18} color={color.pure} />}
                block={false}
                style={styles.sceneAction}
              />
            ) : null}
            {(speechSamples ?? []).map((sample, k) => (
              <View
                key={`m${k}`}
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={[styles.sceneSpeech, styles.measure]}
                onLayout={(e) => {
                  const { width, height: h } = e.nativeEvent.layout;
                  setSampleSizes((prev) => ({ key: samplesKey, sizes: { ...(prev.key === samplesKey ? prev.sizes : {}), [k]: { width, height: h } } }));
                }}
              >
                <View style={styles.sceneBubble}>
                  <Text variant="bodyBold" size={SCENE_SPEECH.size} color={color.dark} numberOfLines={SCENE_SPEECH.lines}>
                    {sample}
                  </Text>
                </View>
              </View>
            ))}
            {speech ? (
              // Copie invisible de la bulle, à sa place habituelle : sa taille réelle décide de la mise en page.
              <View
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={[styles.sceneSpeech, styles.measure]}
                onLayout={(e) => setBubbleSize({ speech, width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
              >
                <View style={styles.sceneBubble}>
                  <Text variant="bodyBold" size={SCENE_SPEECH.size} color={color.dark} numberOfLines={SCENE_SPEECH.lines}>
                    {speech}
                  </Text>
                </View>
              </View>
            ) : null}
            {speech && measured ? (
              <Appear
                key={speech}
                from="below"
                distance={6}
                duration={200}
                style={[styles.sceneSpeech, layout?.bubbleLeft != null ? { left: layout.bubbleLeft, maxWidth: undefined } : null]}
                pointerEvents="none"
              >
                <View style={styles.sceneBubble} accessibilityLiveRegion="polite">
                  <Text variant="bodyBold" size={SCENE_SPEECH.size} color={color.dark} numberOfLines={layout?.lines ?? SCENE_SPEECH.lines}>
                    {speech}
                  </Text>
                  {/* Queue de 12 × 8 en bas à gauche, vers la tête du minimoa (retirée quand elle n'y pointe plus). */}
                  {layout?.tail === false ? null : <View style={styles.sceneTail} />}
                </View>
              </Appear>
            ) : null}
          </Panel>
        </View>
        {dozing && !care ? (
          <View style={[styles.sceneRow, { top: height - 22 }]} pointerEvents="box-none">
            <Button
              label={sleep.wakeLabel}
              onPress={() => actor.current?.wake()}
              accessibilityLabel={sleep.wakeA11y}
              variant="onScene"
              size="sm"
              labelSize={17}
              icon={<Glyph name="sun" size={18} color={color.pure} />}
              block={false}
              style={styles.sceneWake}
            />
          </View>
        ) : care ? (
          <View style={[styles.sceneRow, { top: height - scene.careSize / 2 }]} pointerEvents="box-none">
            {care}
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View style={[{ height }, lifted && styles.lifted, style]}>
    <Panel
      gradient={gradient ?? speciesGradient[pet.species]}
      radius={32}
      padding="none"
      overflow={lifted}
      style={styles.fill}
    >
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.night, night]} />
      {habitat ? <Habitat petSize={petSize} night={!!habitat.night} /> : null}
      <View style={styles.pet} pointerEvents="box-none">
      {petNode}
      </View>
      <View style={styles.head} pointerEvents="box-none">
        <View style={styles.name}>
          {nameNode}
          {moodLabel ? (
            <Chip label={moodLabel} tone="dark" left={<View style={styles.dot} />} style={styles.chip} />
          ) : null}
        </View>
        {action ? (
          <Button
            label={action.label}
            onPress={action.onPress}
            accessibilityLabel={action.accessibilityLabel}
            variant="scene"
            size="sm"
            labelSize={15}
            icon={action.objet ? <Objet name={action.objet} size={22} shadowed={false} /> : undefined}
            block={false}
            style={styles.action}
          />
        ) : null}
      </View>
      {speech ? (
        <View style={styles.speech} pointerEvents="none">
          <SpeechBubble text={speech} tone="dark" tail="left" typing />
        </View>
      ) : null}
      {dozing ? (
        <View style={styles.care}>
          <Button
            label={sleep.wakeLabel}
            onPress={() => actor.current?.wake()}
            accessibilityLabel={sleep.wakeA11y}
            variant="scene"
            size="sm"
            labelSize={17}
            block={false}
            style={styles.wake}
          />
        </View>
      ) : care ? (
        <View style={styles.care} pointerEvents="box-none">
          {care}
        </View>
      ) : null}
    </Panel>
    </View>
  );
}

/** Une pièce de l'habitat : image floue (profondeur de champ), en retrait. */
function Decor({ name, width, style, blur = 2, opacity = 0.7 }: { name: CareProp; width: number; style: object; blur?: number; opacity?: number }) {
  return <Image source={propImage(name)} contentFit="contain" blurRadius={blur} style={[styles.decor, { width, height: width / PROP_RATIO[name], opacity }, style]} />;
}

/**
 * L'habitat de la scène, derrière le pet et discret : le tapis sous ses pieds, la plante à sa gauche, la lampe à sa
 * droite, le cadre au mur, la veilleuse allumée la nuit. Rien ne capte le toucher.
 */
function Habitat({ petSize, night }: { petSize: number; night: boolean }) {
  const frame = petSize * 0.2;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Decor name="cadre" width={frame} blur={1} opacity={0.55} style={{ right: petSize * 0.08, top: 58, transform: [{ rotate: '4deg' }] }} />
      <Decor name="tapis" width={petSize * 0.86} blur={0} opacity={0.5} style={{ right: 6 + petSize * 0.07, bottom: -petSize * 0.04 }} />
      <Decor name="plante" width={petSize * 0.24} style={{ right: petSize * 0.86, bottom: 4 }} />
      <Decor name={night ? 'veilleuse' : 'lampe'} width={petSize * (night ? 0.16 : 0.2)} blur={night ? 0 : 2} opacity={night ? 0.95 : 0.6} style={{ right: 2, bottom: 6 }} />
      {night ? <View style={[styles.glow, { right: -petSize * 0.06, bottom: -petSize * 0.02, width: petSize * 0.36, height: petSize * 0.36, borderRadius: petSize }]} /> : null}
    </View>
  );
}

const styles = themed(() => ({
  fill: { flex: 1 },
  decor: { position: 'absolute' },
  // Halo de la veilleuse : un disque jaune très transparent.
  glow: { position: 'absolute', backgroundColor: alpha(color.accent, 0.12) },
  // Pet attrapé : le panneau passe devant ses voisins et ne le rogne plus.
  lifted: { zIndex: 10, elevation: 10 },
  night: { borderRadius: 32, backgroundColor: alpha(color.night, 1) },
  // `.panneau` : rayon 32, padding 14 16.
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, paddingTop: 14, paddingLeft: 16, paddingRight: 14 },
  name: { flexShrink: 1, minWidth: 0, alignItems: 'flex-start' },
  // `.humeur` : inclinée de −3°, fond sombre opaque (jamais translucide sur un minimoa).
  chip: { marginTop: 6, transform: [{ rotate: '-3deg' }] },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.lime },
  // `.garde` : 44 pt.
  action: { height: 44, paddingHorizontal: 18 },
  speech: { position: 'absolute', left: 16, top: 96, maxWidth: 168, zIndex: 2 },
  // `.soins` / `.reveil` : à 12 du bord gauche et du bas.
  care: { position: 'absolute', left: 12, bottom: 12, zIndex: 3 },
  wake: { height: 44, paddingHorizontal: 20 },
  // `.moa` : à −6 du bord droit, −12 sous le bas du panneau.
  pet: { position: 'absolute', right: -6, bottom: -12 },
  // Scène V7.
  nightScene: { borderRadius: radius.scene, backgroundColor: alpha(color.scene, 1) },
  petCentered: { position: 'absolute', left: '50%' },
  sceneName: { position: 'absolute', left: 16, top: 14, right: 150, alignItems: 'flex-start', zIndex: 3 },
  moodText: { marginTop: -2, lineHeight: 20 },
  sceneAction: { position: 'absolute', right: 14, top: 14, zIndex: 4, height: 44, paddingLeft: 12, paddingRight: 16, borderRadius: radius.button },
  // La couronne seule : un rond de 44, l'objet au centre exact.
  sceneCrown: { position: 'absolute', right: 14, top: 14, zIndex: 4, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.verre.teinte, borderWidth: 1, borderColor: theme.verre.filet },
  sceneSpeech: { position: 'absolute', right: SCENE_SPEECH.right, top: SCENE_SPEECH.top, maxWidth: SCENE_SPEECH.maxWidth, zIndex: 4 },
  // Pas encore mesurée, ou copie de mesure : invisible, sans place pour VoiceOver.
  measure: { opacity: 0 },
  sceneBubble: {
    paddingHorizontal: 12,
    paddingVertical: SCENE_SPEECH.padV,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    borderBottomLeftRadius: 4,
    // Bulle du minimoa (W-Accueil) : jaune Minimoa, encre sombre.
    backgroundColor: color.accent,
  },
  sceneTail: { position: 'absolute', left: 0, bottom: -7, width: 0, height: 0, borderTopWidth: 8, borderRightWidth: 12, borderTopColor: color.accent, borderRightColor: 'transparent' },
  sceneRow: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 3 },
  sceneWake: { height: 44, paddingLeft: 16, paddingRight: 20, borderRadius: radius.button, ...shadow.soft },
}));
