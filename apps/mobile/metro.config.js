// Monorepo pnpm : expo/metro-config détecte le workspace tout seul (watchFolders, nodeModulesPaths).
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// Skia sur le web (film d'ouverture) : CanvasKit est un fichier `.wasm`, servi comme une image ; il n'est demandé que
// par `features/intro/skia.web.ts`, donc jamais embarqué dans l'app iPhone.
config.resolver.assetExts.push('wasm');

module.exports = config;
