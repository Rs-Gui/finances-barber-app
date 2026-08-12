import { Preferences } from '@capacitor/preferences'
import type { DadosPersistidos, Repositorio, ResultadoCarga } from './repositorio'

const CHAVE_LANCAMENTOS = 'lancamentos'
const CHAVE_ATALHOS = 'atalhos'
const CHAVE_PREFERENCIAS = 'preferencias'

/**
 * Grava no armazenamento nativo do Android (SharedPreferences). No navegador,
 * o plugin cai para localStorage, o que serve ao desenvolvimento.
 */
export const repositorioNativo: Repositorio = {
  async carregar(): Promise<ResultadoCarga> {
    const [brutoLancamentos, brutoAtalhos, brutoPreferencias] = await Promise.all([
      Preferences.get({ key: CHAVE_LANCAMENTOS }),
      Preferences.get({ key: CHAVE_ATALHOS }),
      Preferences.get({ key: CHAVE_PREFERENCIAS }),
    ])

    let corrompido = false

    function lerLista<T>(bruto: string | null): T[] {
      if (bruto === null || bruto === '') return []
      try {
        const valor: unknown = JSON.parse(bruto)
        if (!Array.isArray(valor)) {
          corrompido = true
          return []
        }
        return valor as T[]
      } catch {
        corrompido = true
        return []
      }
    }

    // Preferência ilegível não é dado perdido: cai no padrão sem alarmar.
    let preferencias: { ultimoEnvio?: number; grafico?: string } = {}
    if (brutoPreferencias.value) {
      try {
        const lido: unknown = JSON.parse(brutoPreferencias.value)
        if (typeof lido === 'object' && lido !== null) preferencias = lido
      } catch {
        preferencias = {}
      }
    }

    return {
      lancamentos: lerLista(brutoLancamentos.value),
      atalhos: lerLista(brutoAtalhos.value),
      ultimoEnvio: preferencias.ultimoEnvio,
      grafico: preferencias.grafico,
      corrompido,
    }
  },

  async salvar(dados: DadosPersistidos): Promise<void> {
    await Preferences.set({
      key: CHAVE_LANCAMENTOS,
      value: JSON.stringify(dados.lancamentos),
    })
    await Preferences.set({
      key: CHAVE_ATALHOS,
      value: JSON.stringify(dados.atalhos),
    })
    await Preferences.set({
      key: CHAVE_PREFERENCIAS,
      value: JSON.stringify({ ultimoEnvio: dados.ultimoEnvio, grafico: dados.grafico }),
    })
  },
}
