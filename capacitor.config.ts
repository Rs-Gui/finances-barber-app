import type { CapacitorConfig } from '@capacitor/cli'
import marca from './marca.json'

/**
 * Tudo que identifica o app vem de `marca.json`. Para fazer o seu, edite aquele
 * arquivo e rode `npm run marca` — nada aqui precisa ser tocado.
 */
const config: CapacitorConfig = {
  appId: marca.appId,
  appName: marca.nome,
  webDir: 'dist',
  android: {
    backgroundColor: marca.cores.fundo,
  },
  plugins: {
    SplashScreen: {
      backgroundColor: marca.cores.fundo,
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      // O app esconde o splash quando monta. Como a tela de abertura mostra a
      // mesma marca sobre o mesmo fundo, a passagem não pisca.
      launchAutoHide: false,
    },
  },
}

export default config
