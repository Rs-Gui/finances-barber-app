import type { Atalho, Lancamento } from '../dominio/tipos'

export interface DadosPersistidos {
  lancamentos: Lancamento[]
  atalhos: Atalho[]
  /** Quando o dono enviou um backup para fora do aparelho pela última vez. */
  ultimoEnvio?: number
  /** Gráfico escolhido nos relatórios; lembrado entre sessões. */
  grafico?: string
}

export interface ResultadoCarga extends DadosPersistidos {
  /** true quando o que estava gravado não pôde ser lido e foi descartado. */
  corrompido: boolean
}

export interface Repositorio {
  carregar(): Promise<ResultadoCarga>
  salvar(dados: DadosPersistidos): Promise<void>
}

/** Implementação para testes: guarda tudo em memória e sabe simular falhas. */
export function criarRepositorioMemoria(
  inicial: Partial<DadosPersistidos> = {},
  opcoes: { falharAoSalvar?: boolean; corrompido?: boolean } = {},
): Repositorio {
  let dados: DadosPersistidos = {
    lancamentos: inicial.lancamentos ?? [],
    atalhos: inicial.atalhos ?? [],
    ultimoEnvio: inicial.ultimoEnvio,
    grafico: inicial.grafico,
  }

  return {
    async carregar() {
      return { ...dados, corrompido: opcoes.corrompido ?? false }
    },
    async salvar(novos) {
      if (opcoes.falharAoSalvar) throw new Error('falha simulada de gravação')
      dados = {
        lancamentos: [...novos.lancamentos],
        atalhos: [...novos.atalhos],
        ultimoEnvio: novos.ultimoEnvio,
        grafico: novos.grafico,
      }
    },
  }
}
