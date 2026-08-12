import { MARCA } from '../marca'
import type { Atalho, Lancamento } from '../dominio/tipos'
import type { DadosPersistidos } from './repositorio'

/**
 * Vem de `marca.json`. Um app só restaura backup da própria assinatura: sem
 * isso, o caixa de um salão entraria por cima do de outro sem aviso nenhum.
 */
const ASSINATURA = MARCA.assinaturaBackup
const VERSAO = 1

export interface Backup {
  app: string
  versao: number
  gerado: string
  lancamentos: Lancamento[]
  atalhos: Atalho[]
}

export function montarBackup(dados: DadosPersistidos, gerado: Date): string {
  const backup: Backup = {
    app: ASSINATURA,
    versao: VERSAO,
    gerado: gerado.toISOString(),
    lancamentos: dados.lancamentos,
    atalhos: dados.atalhos,
  }
  return JSON.stringify(backup)
}

/** A data no nome evita que um envio sobrescreva o anterior no destino. */
export function nomeDoArquivo(gerado: Date): string {
  const mes = String(gerado.getMonth() + 1).padStart(2, '0')
  const dia = String(gerado.getDate()).padStart(2, '0')
  return `${ASSINATURA}-backup-${gerado.getFullYear()}-${mes}-${dia}.json`
}

type Leitura = { ok: true; backup: Backup } | { ok: false; erro: string }

/**
 * Restaurar um arquivo errado por cima dos lançamentos é pior que não
 * restaurar, então cada recusa tem motivo próprio e legível.
 */
export function lerBackup(texto: string): Leitura {
  let cru: unknown
  try {
    cru = JSON.parse(texto)
  } catch {
    return { ok: false, erro: 'Esse arquivo está ilegível. Escolha um backup do app.' }
  }

  if (typeof cru !== 'object' || cru === null) {
    return { ok: false, erro: `Esse arquivo não é um backup do ${MARCA.nome}.` }
  }

  const b = cru as Partial<Backup>

  if (b.app !== ASSINATURA) {
    return { ok: false, erro: `Esse arquivo não é um backup do ${MARCA.nome}.` }
  }
  if (typeof b.versao !== 'number' || b.versao > VERSAO) {
    return {
      ok: false,
      erro: 'Esse backup veio de uma versão mais nova do app. Atualize o app para restaurar.',
    }
  }
  if (!Array.isArray(b.lancamentos) || !Array.isArray(b.atalhos)) {
    return { ok: false, erro: 'Esse backup está incompleto.' }
  }

  return {
    ok: true,
    backup: {
      app: b.app,
      versao: b.versao,
      gerado: typeof b.gerado === 'string' ? b.gerado : '',
      lancamentos: b.lancamentos,
      atalhos: b.atalhos,
    },
  }
}
