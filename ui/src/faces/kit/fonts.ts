// Fonts a user may put on any widget. Each loads only when chosen, and only the parts of the alphabet that are used.
const pick: Record<string, () => Promise<unknown>> = {
  Alegreya: () => import('@fontsource-variable/alegreya/index.css'),
  Anybody: () => import('@fontsource-variable/anybody/index.css'),
  'Barlow Condensed': () => import('@fontsource/barlow-condensed/600.css'),
  'Big Shoulders': () => import('@fontsource-variable/big-shoulders/index.css'),
  Bungee: () => import('@fontsource/bungee/400.css'),
  Charm: () => import('@fontsource/charm/400.css'),
  Cormorant: () => import('@fontsource-variable/cormorant/index.css'),
  'Dancing Script': () => import('@fontsource-variable/dancing-script/index.css'),
  Fraunces: () => import('@fontsource-variable/fraunces/index.css'),
  Geologica: () => import('@fontsource-variable/geologica/index.css'),
  'Grenze Gotisch': () => import('@fontsource-variable/grenze-gotisch/index.css'),
  'Hanken Grotesk': () => import('@fontsource-variable/hanken-grotesk/index.css'),
  Imbue: () => import('@fontsource-variable/imbue/index.css'),
  Jaro: () => import('@fontsource-variable/jaro/index.css'),
  'JetBrains Mono': () => import('@fontsource-variable/jetbrains-mono/index.css'),
  Jura: () => import('@fontsource-variable/jura/index.css'),
  Lexend: () => import('@fontsource-variable/lexend/index.css'),
  Newsreader: () => import('@fontsource-variable/newsreader/index.css'),
  Onest: () => import('@fontsource-variable/onest/index.css'),
  Pattaya: () => import('@fontsource/pattaya/400.css'),
  'Playpen Sans': () => import('@fontsource-variable/playpen-sans/index.css'),
  Podkova: () => import('@fontsource-variable/podkova/index.css'),
  'Potta One': () => import('@fontsource/potta-one/400.css'),
  'Red Rose': () => import('@fontsource-variable/red-rose/index.css'),
  Saira: () => import('@fontsource-variable/saira/index.css'),
  'Shantell Sans': () => import('@fontsource-variable/shantell-sans/index.css'),
  'Smooch Sans': () => import('@fontsource-variable/smooch-sans/index.css'),
  Tektur: () => import('@fontsource-variable/tektur/index.css'),
  Unbounded: () => import('@fontsource-variable/unbounded/index.css'),
  'Yeseva One': () => import('@fontsource/yeseva-one/400.css'),
}
export const FONTS = Object.keys(pick)
/** CSS value for a chosen font; also starts loading it. Unknown names are passed on as an installed font. */
export function useFont(name: string): string {
  if (!name) return ''
  void pick[name]?.()
  return `'${name} Variable', '${name}'`
}
