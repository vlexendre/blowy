import type { Outfit, Species } from '@blowy/domain';
import { View } from 'react-native';

import { Figure } from '../atoms/Figure';
import { Verre } from '../atoms/Verre';
import { CtaButton, speciesRing } from '../molecules/NightKit';
import { PromiseTemplate } from './PromiseTemplate';

export interface HelloSentTemplateProps {
  me: { species: Species; outfit?: Outfit | null; label: string } | null;
  them: { species: Species; outfit?: Outfit | null; label: string };
  title: string;
  text: string;
  actionLabel: string;
  onAction: () => void;
}

/**
 * Ton bonjour est parti (W-C2) : les deux minimoas (150 pt) et la main de verre entre eux, sur le halo du minimoa de
 * l'autre ; « TON BONJOUR EST PARTI », ce qui se passe ensuite, « Retour à Nino ».
 */
export function HelloSentTemplate({ me, them, title, text, actionLabel, onAction }: HelloSentTemplateProps) {
  return (
    <PromiseTemplate
      glow={{ color: speciesRing[them.species], size: 560, top: 130, opacity: 0.34 }}
      heroTop={170}
      hero={
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          {me ? (
            <View style={{ marginRight: -6 }}>
              <Figure species={me.species} outfit={me.outfit} w={150} h={193} accessibilityLabel={me.label} />
            </View>
          ) : null}
          <View style={{ marginHorizontal: -10, marginBottom: 60 }}>
            <Verre name="main" size={90} float />
          </View>
          <View style={{ marginLeft: -6 }}>
            <Figure species={them.species} outfit={them.outfit} w={150} h={198} accessibilityLabel={them.label} />
          </View>
        </View>
      }
      title={title}
      titleSize={40}
      textTop={420}
      text={text}
      actions={<CtaButton label={actionLabel} onPress={onAction} />}
    />
  );
}
