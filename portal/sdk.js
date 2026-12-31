// SDK do CrazyGames, na integração básica: idioma, aviso de carregamento, de início e fim de partida, e som desligado pelo portal.
// O jogo nunca depende dele: se não carregar, falhar ou demorar, tudo abre e joga do mesmo jeito. Sem anúncio nesta versão
const ENDERECO = 'https://sdk.crazygames.com/crazygames-sdk-v3.js',
  ESPERA = 1500; // quanto a abertura aguarda o idioma. Fora do portal, o SDK leva 7 segundos para desistir
let sdk = null,
  carregou = false,
  jogando = false,
  mudo = false,
  avisa = () => {};
const chama = nome => {
  try {
    const r = sdk && sdk.game[nome]();
    if (r && r.catch) r.catch(() => {});
  } catch (e) {}
};
const pronto = new Promise(ok => {
  const s = document.createElement('script');
  s.async = true;
  s.src = ENDERECO;
  s.onerror = () => ok(null);
  s.onload = async () => {
    try {
      const q = window.CrazyGames.SDK;
      await q.init();
      ok(q.environment === 'disabled' ? null : q);
    } catch (e) {
      ok(null);
    }
  };
  document.head.append(s);
}).then(q => {
  sdk = q;
  if (!q) return;
  // Chegou depois: conta ao portal em que ponto o jogo está
  if (!carregou) chama('loadingStart');
  if (jogando) chama('gameplayStart');
  try {
    const som = v => avisa((mudo = !!(v && v.muteAudio)));
    som(q.game.settings);
    q.game.addSettingsChangeListener(som);
  } catch (e) {}
});
// ?lang=pt e ?lang=en servem para conferir os textos fora do portal
export async function idioma() {
  const pedido = new URLSearchParams(location.search).get('lang');
  if (pedido) return pedido;
  await Promise.race([pronto, new Promise(ok => setTimeout(ok, ESPERA))]);
  try {
    return sdk.user.systemInfo.locale;
  } catch (e) {
    return 'en';
  }
}
export function abriu() {
  carregou = true;
  chama('loadingStop');
}
// Só avisa quando muda: jogando, ou parado em menu, pausa, carregamento e fim de missão
export function partida(v) {
  if (v === jogando) return;
  jogando = v;
  chama(v ? 'gameplayStart' : 'gameplayStop');
}
export function aoMudarSom(f) {
  avisa = f;
  f(mudo);
}
