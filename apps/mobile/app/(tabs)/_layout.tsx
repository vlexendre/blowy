import { BottomTabBar, type BottomTabItem, color } from '@blowy/ui';
import { Redirect, Tabs, useIsFocused } from 'expo-router';

import { useEncounters } from '@/features/encounters';
import { totalUnread, useLinks } from '@/features/links';
import { useMe } from '@/features/me';
import { useCareMode, usePet } from '@/features/pet';
import { useGate } from '@/features/session';
import { useWidgetSync } from '@/features/widgets';
import { useNotificationsBridge } from '@/features/notifications';
import { tabs } from '@/locales/chats';

/** Onglet de départ quand on arrive directement sur un autre (lien profond, rechargement web). */
export const unstable_settings = { initialRouteName: 'pet' };

type TabKey = 'pet' | 'rencontres' | 'chats' | 'moi';
const KEYS: readonly TabKey[] = ['pet', 'rencontres', 'chats', 'moi'];
const isTab = (name: string | undefined): name is TabKey => KEYS.includes(name as TabKey);
/** Onglet allumé pour un écran sans onglet à lui (Habitudes : Minimoa ; Groupes : Chats). */
const PARENT: Record<string, TabKey> = { habitudes: 'pet', groupes: 'chats' };

/**
 * Onglets principaux (décision du 13 déc. 2026) : Minimoa · Rencontres · Chats · Moi, chacun avec son libellé visible
 * sous son objet de verre (maison, main, bulle, cœur), sur la barre flottante du design system. Rencontres : les présentations du jour et l'entrée de
 * la carte « Autour de toi » (`/carte`, écran poussé). Pastilles : bonjours reçus (Rencontres), non lus (Chats).
 * VoiceOver lit le rôle, l'état et la pastille (« Chats, 3 non lus »).
 */
export default function TabsLayout() {
  const gate = useGate();
  // Widgets iOS et activités en direct (no-op ailleurs).
  useWidgetSync(gate);
  // Notification touchée (même app fermée) → son écran ; appareil réenregistré au retour au premier plan.
  useNotificationsBridge(gate);
  const links = useLinks();
  const encounters = useEncounters();
  const pet = usePet().data?.pet;
  const careMode = useCareMode((st) => st.on);
  const me = useMe(gate === 'ready').data;
  // Faux quand un écran est poussé par-dessus les onglets (lien, garde-robe…) : aucun pet décoratif alors.
  const focused = useIsFocused();
  const hellos = encounters.data?.incoming.length ?? 0;
  const unread = totalUnread(links.data);
  const items: BottomTabItem<TabKey>[] = [
    { key: 'pet', label: tabs.pet, glyph: 'minimoa', objet: 'maison' },
    {
      key: 'rencontres',
      label: tabs.rencontres,
      glyph: 'pin',
      objet: 'main',
    },
    {
      key: 'chats',
      label: tabs.chats,
      glyph: 'chat',
      objet: 'bulle',
      // Les bonjours reçus attendent une réponse en tête de Chats (W-C4) : la pastille les compte avec les non lus.
      badge: unread + hellos,
      accessibilityLabel: unread + hellos > 0 ? tabs.badgeA11y.chats(tabs.chats, unread + hellos) : undefined,
    },
    { key: 'moi', label: tabs.moi, glyph: 'person', objet: 'coeur' },
  ];
  // Session expirée ou fermée pendant qu'on est dans les onglets : retour à l'accueil.
  if (gate === 'signedOut') return <Redirect href="/(onboarding)/welcome" />;
  if (gate === 'needsOnboarding') return <Redirect href="/" />;
  // Photo retirée (rattrapage du minuteur sans visage entier : plus de photo, jamais « contrôlée »), ou compte ancien
  // sans photo : retour à la photo prise sur le moment (V7-Verif). Une photo en attente de contrôle (photo présente,
  // pas encore contrôlée) laisse passer.
  if (me && me.plans && !me.plans.photoVerifiedAt && !me.avatarUrl) return <Redirect href={{ pathname: '/verif', params: { next: '/(tabs)/rencontres' } }} />;
  return (
    <>
      <Tabs
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.night } }}
        tabBar={({ state, navigateToTab }) => {
          const current = state.routes[state.index]?.name;
          return (
            <BottomTabBar
              // W-Soin : la barre se range pendant qu'on s'occupe du minimoa (jamais démontée : verre natif).
              hidden={careMode}
              items={items}
              activeKey={isTab(current) ? current : (current && PARENT[current]) || 'pet'}
              accessibilityLabel={tabs.a11y}
              // Rarement, le pet passe la tête au-dessus de l'onglet choisi (budget dans @blowy/ui : ~1 sur 10, 3 min de pause).
              peek={pet && focused ? { species: pet.species, mood: 'joie', seed: pet.id } : undefined}
              onPress={(key) => {
                const route = state.routes.find((r) => r.name === key);
                if (route && (current !== key)) navigateToTab(route.key);
              }}
            />
          );
        }}
      >
        <Tabs.Screen name="pet" options={{ title: tabs.pet }} />
        <Tabs.Screen name="rencontres" options={{ title: tabs.rencontres }} />
        <Tabs.Screen name="chats" options={{ title: tabs.chats }} />
        <Tabs.Screen name="moi" options={{ title: tabs.moi }} />
        {/* Écrans sous les onglets sans onglet à eux (W-B6, W-C7) : la barre (faite main) ne les montre pas, l’onglet parent reste allumé. `href: null` les rendrait inaccessibles sur le web. */}
        <Tabs.Screen name="habitudes" options={{ title: tabs.pet }} />
        <Tabs.Screen name="groupes" options={{ title: tabs.chats }} />
      </Tabs>
      {/* Retour dans l'app : le salut est joué par le minimoa de l'accueil lui-même (`useHelloWave`), rien par-dessus le contenu. */}
    </>
  );
}
