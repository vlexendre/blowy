/** Ancienne adresse des habitudes : depuis W-B6, l'écran vit sous les onglets (`/habitudes`, barre visible). */
import { Redirect } from 'expo-router';

export default function OldHabits() {
  return <Redirect href="/(tabs)/habitudes" />;
}
