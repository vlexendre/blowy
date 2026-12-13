import type { Outfit, Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { View } from 'react-native';

import type { VerreName } from '../assets/verre';
import { Medallion } from '../atoms/Medallion';
import { Typo } from '../atoms/Typo';
import { Verre } from '../atoms/Verre';
import { CtaButton, ItemRow, NightCard, speciesRing } from '../molecules/NightKit';

export interface ConversationAvatar {
  species?: Species;
  outfit?: Outfit | null;
  /** Groupe : l'objet de verre de son habitude à la place d'un minimoa. */
  verre?: VerreName;
  /** Cercle à la couleur du minimoa (non lu, bonjour) ; sinon le filet. */
  ring?: boolean;
}

/** Médaillon de 56 pt d'une conversation : le minimoa de l'autre, ou l'objet de verre d'un groupe. */
export function ConversationMedallion({ species, outfit, verre, ring, size = 56 }: ConversationAvatar & { size?: number }) {
  if (species) return <Medallion species={species} outfit={outfit} size={size} ring={ring ? speciesRing[species] : kit.filetMedaillon} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: kit.filetMedaillon, backgroundColor: kit.fond, alignItems: 'center', justifyContent: 'center' }}>
      <Verre name={verre ?? 'bulle'} size={size * 0.7} />
    </View>
  );
}

export interface ConversationRowProps {
  avatar: ConversationAvatar;
  title: string;
  preview: string;
  time?: string;
  unread?: boolean;
  unreadLabel?: string;
  onPress: () => void;
  accessibilityLabel?: string;
}

/** Une conversation (W-C4) : médaillon, prénom (16 gras), dernier message, heure et point jaune non lu. */
export function ConversationRow({ avatar, title, preview, time, unread, unreadLabel, onPress, accessibilityLabel }: ConversationRowProps) {
  return (
    <ItemRow
      left={<ConversationMedallion {...avatar} />}
      title={title}
      subtitle={preview}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel ?? [title, preview, time, unread ? unreadLabel : null].filter(Boolean).join(', ')}
      right={
        <View style={{ alignItems: 'flex-end', gap: 6, alignSelf: 'center' }}>
          {time ? (
            <Typo size={13} color={kit.texte2}>
              {time}
            </Typo>
          ) : null}
          {unread ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: kit.jaune }} /> : null}
        </View>
      }
    />
  );
}

export interface HelloCardNightProps {
  species: Species;
  outfit?: Outfit | null;
  title: string;
  subtitle?: string | null;
  actionLabel: string;
  onAction: () => void;
  loading?: boolean;
  onOpen: () => void;
  openLabel: string;
}

/** Un bonjour à rendre (W-C4), sur une ligne : médaillon cerclé, « Léa t’a dit bonjour », « 86 % · 3 points communs », « Accepter ». */
export function HelloCardNight({ species, outfit, title, subtitle, actionLabel, onAction, loading, onOpen, openLabel }: HelloCardNightProps) {
  return (
    <NightCard>
      <ItemRow
        left={<Medallion species={species} outfit={outfit} size={56} ring={speciesRing[species]} />}
        title={title}
        subtitle={subtitle}
        onPress={onOpen}
        accessibilityLabel={openLabel}
        right={<CtaButton label={actionLabel} onPress={onAction} loading={loading} tone="small" />}
      />
    </NightCard>
  );
}
