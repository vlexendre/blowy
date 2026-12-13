/**
 * Web : Skia dessine avec CanvasKit (WebAssembly), chargé avant le film. Le `.wasm` est un fichier du paquet servi par
 * Metro comme une image (`metro.config.js`).
 */
import { Asset } from 'expo-asset';

export async function loadSkia(): Promise<void> {
  const { LoadSkiaWeb } = await import('@shopify/react-native-skia/lib/module/web');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const wasm = Asset.fromModule(require('canvaskit-wasm/bin/full/canvaskit.wasm') as number);
  await LoadSkiaWeb({ locateFile: () => wasm.uri });
}
