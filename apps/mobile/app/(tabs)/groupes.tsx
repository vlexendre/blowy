/**
 * Groupes (W-C7), sous les onglets (Chats allumé) : « Tenir une habitude à plusieurs » / GROUPES, une carte par
 * groupe (objet de verre de l'habitude, nom, membres et jours tenus, pastille de série ou « 2 sur 3 » en formation,
 * les minimoas des membres), la règle des trois. Hors maquette, pour ne rien cacher : les invitations reçues et
 * « Nouveau groupe » (Minimoa+ à la limite). Ouvert depuis Chats (ligne « Groupes »).
 */
import { GROUP_MIN_MEMBERS } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { CtaButton, GroupNightCard, ListTemplate, Skeleton, Typo } from '@blowy/ui';
import { useRouter } from 'expo-router';

import { ScreenMotion } from '@/core';
import { GroupsBlock, useGroups } from '@/features/groups';
import { habitVerre } from '@/features/habits';
import { useLinks } from '@/features/links';
import { openPlus } from '@/features/plus';
import { groupes } from '@/locales/groupes';

const g = groupes.list;

export default function GroupesScreen() {
  const router = useRouter();
  const groups = useGroups();
  const links = useLinks();
  const data = groups.data;
  const live = (links.data ?? []).filter((l) => l.status === 'active').length;
  const list = (data?.groups ?? []).filter((x) => x.status !== 'closed');
  return (
    <ScreenMotion>
      <ListTemplate kicker={g.pageKicker} title={g.pageTitle}>
        <GroupsBlock links={live} now={new Date()} onOpen={(id) => router.push(`/groupe/${id}`)} onCreate={() => router.push('/groupe/nouveau')} invitationsOnly />
        {!data ? <Skeleton height={124} radius="lg" /> : null}
        {list.map((x) => {
          const forming = x.status === 'forming';
          const line = forming ? g.formingLine(Math.max(0, GROUP_MIN_MEMBERS - x.memberCount)) : x.habit ? g.line(x.memberCount, x.habit.streak) : g.lineFree(x.memberCount);
          return (
            <GroupNightCard
              key={x.id}
              icon={x.habit ? habitVerre(x.habit.habitId) : 'bulle'}
              name={x.name}
              line={line}
              streak={!forming && x.habit && x.habit.streak > 0 ? { label: String(x.habit.streak), accessibilityLabel: g.streakA11y(x.habit.streak) } : null}
              seats={forming ? g.seats(x.memberCount, GROUP_MIN_MEMBERS) : null}
              species={x.memberSpecies ?? []}
              onPress={() => router.push(`/groupe/${x.id}`)}
              accessibilityLabel={`${x.name}, ${line}`}
            />
          );
        })}
        <Typo size={13} leading={1.45} color={kit.texte2} style={{ marginHorizontal: 8, marginTop: 4 }}>
          {g.note}
        </Typo>
        {data ? <CtaButton label={g.newGroup} tone="outline" onPress={() => (data.canCreate ? router.push('/groupe/nouveau') : openPlus('generic'))} /> : null}
      </ListTemplate>
    </ScreenMotion>
  );
}
