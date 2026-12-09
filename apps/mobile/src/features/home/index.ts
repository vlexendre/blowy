/**
 * Accueil (V7-Accueil) : la séance du jour vue de l'accueil (`logic.ts`, pur et testé), le minimoa qui joue (`usePetPlay`),
 * la scène composée de @blowy/ui (`HomePanel`). L'écran `app/(tabs)/pet.tsx` ne fait qu'assembler.
 */
export * from './logic';
export { usePetPlay, type PetPlay } from './play';
export { HomePanel } from './HomePanel';
export { useHomeVisit } from './visit';
export { useHomeCompact } from './compact';
export { isEvening } from './greeting';
