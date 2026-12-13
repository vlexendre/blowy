/**
 * Ancienne étape « cinq questions » de l'inscription : remplacée par le test de vision (W-A3). Un brouillon repris ici
 * (ou un ancien lien) continue au test.
 */
import { Redirect } from 'expo-router';

export default function Questions() {
  return <Redirect href="/(onboarding)/test" />;
}
