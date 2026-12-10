import { View } from 'react-native';

import { Objet } from '../atoms/Objet';
import { Text } from '../atoms/Text';
import { Title } from '../atoms/Title';
import { SeatFaces, type SeatFace } from '../molecules/SeatFaces';
import { Appear } from '../motion/Appear';
import { space, themed } from '../theme';

export interface ConfirmedHeroProps {
  title: string;
  planTitle: string;
  /** La tablée, nette (le flou tombe à la confirmation). */
  seats: readonly SeatFace[];
  seatsA11y: string;
  /** « Camille · Sasha · Malo · Léa ». */
  names: string;
  /** « 20 h · Le Petit Zinc, rue de Bretagne ». */
  venue: string;
  line?: string | null;
}

/** Plan confirmé (V7-Confirme) : le cotillon, le titre du plan, les visages nets, les prénoms, l'heure et le lieu. */
export function ConfirmedHero({ title, planTitle, seats, seatsA11y, names, venue, line }: ConfirmedHeroProps) {
  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <Title text={title} variant="h1" center />
        <Objet name="cotillon" size={56} float />
      </View>
      <Text variant="bodyBold" size={19} center>
        {planTitle}
      </Text>
      <Appear distance={12} duration={420}>
        <SeatFaces seats={seats} size={72} layout="row" accessibilityLabel={seatsA11y} style={styles.faces} />
      </Appear>
      <Text variant="bodyBold" size={16} center>
        {names}
      </Text>
      <Text variant="bodyBold" size={16} center>
        {venue}
      </Text>
      {line ? (
        <Text size={16} muted center>
          {line}
        </Text>
      ) : null}
    </View>
  );
}

const styles = themed(() => ({
  root: { alignItems: 'center', gap: space.md, paddingTop: space.xl },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  faces: { justifyContent: 'center', flexWrap: 'wrap' },
}));
