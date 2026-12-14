import type { Outfit, Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { Modal, View } from 'react-native';

import { At } from '../atoms/At';
import { Figure } from '../atoms/Figure';
import { Glow } from '../atoms/Glow';
import { Typo } from '../atoms/Typo';
import { CanvasShiftProvider, titleText } from '../lib/canvas';
import { useOverlay } from '../lib/overlay';
import { CtaButton } from '../molecules/NightKit';
import { Appear } from '../motion/Appear';
import type { TitleContent } from '../types';

export interface UnlockSheetProps {
  visible: boolean;
  /** L'objet débloqué (`PetView.newItems`). */
  itemId: string;
  /** Son nom (`itemLabel`), lu par le lecteur d'écran. */
  itemName: string;
  /** Le minimoa, déjà habillé avec l'objet (aperçu). */
  pet: { species: Species; outfit?: Outfit | null; name?: string };
  /** Au-dessus du titre : ce qui l'a fait gagner (« 7 jours d’affilée »). */
  kicker: string;
  /** « UNE CASQUETTE POUR NINO » */
  title: TitleContent;
  /** Sous le titre (« Elle est dans sa garde-robe. »). */
  text?: string;
  /** Bouton jaune (« La porter »). */
  wearLabel: string;
  onWear: () => void;
  wearing?: boolean;
  /** Bouton contour (« Plus tard »). */
  closeLabel: string;
  onClose: () => void;
}

/**
 * Objet gagné (W-B4), plein écran : le halo d'or, le minimoa qui porte déjà l'objet (300 pt, centré à 150), ce qui
 * l'a fait gagner, le titre de 40 pt, « Elle est dans sa garde-robe. », « Plus tard » et « La porter ».
 */
export function UnlockSheet({ visible, itemName, pet, kicker, title, text, wearLabel, onWear, wearing, closeLabel, onClose }: UnlockSheetProps) {
  useOverlay(visible);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <CanvasShiftProvider>
        <View accessibilityViewIsModal style={{ flex: 1, backgroundColor: kit.fond, overflow: 'hidden' }}>
          <Glow color={kit.or} size={600} top={120} opacity={0.34} />
          <At top={150} center>
            <Appear distance={16}>
              <Figure species={pet.species} outfit={pet.outfit} crop="dressed" w={300} h={330} animated accessibilityLabel={[pet.name, itemName].filter(Boolean).join(', ')} />
            </Appear>
          </At>
          <At top={500} left={24} right={24}>
            <Appear delay={160} distance={10} style={{ gap: 10 }}>
              <Typo size={13} weight={600} color={kit.texte2} center>
                {kicker}
              </Typo>
              <Typo size={40} weight="display" upper center leading={0.98} accessibilityRole="header">
                {titleText(title)}
              </Typo>
              {text ? (
                <Typo size={16} color={kit.texte2} center>
                  {text}
                </Typo>
              ) : null}
            </Appear>
          </At>
          <At bottom={34} left={16} right={16} style={{ flexDirection: 'row', gap: 10 }}>
            <CtaButton label={closeLabel} tone="outline" weight={600} width={120} onPress={onClose} />
            <CtaButton label={wearLabel} flex onPress={onWear} loading={wearing} />
          </At>
        </View>
      </CanvasShiftProvider>
    </Modal>
  );
}
