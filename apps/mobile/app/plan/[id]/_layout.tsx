import { color } from '@blowy/ui';
import { Stack } from 'expo-router';

/** Un lien profond vers le chat ou le lendemain garde la fiche du plan en dessous. */
export const unstable_settings = { initialRouteName: 'index' };

/** Pile d'un plan : la fiche, la tournée, le chat, le lendemain, la sécurité (menu en feuille, motif). */
export default function PlanLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.night }, animation: 'slide_from_right' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="confirme" options={{ animation: 'fade' }} />
      <Stack.Screen name="securite" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
    </Stack>
  );
}
