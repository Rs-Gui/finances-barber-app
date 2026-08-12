import type { Backup } from '../dados/backup'
import type { DadosPersistidos, Repositorio } from '../dados/repositorio'
import { instanteDe } from '../dominio/dataLancamento'
import { ATALHOS_PADRAO } from '../dominio/padroes'
import type { Atalho, Lancamento, Pagamento, Tipo } from '../dominio/tipos'

export interface Estado {
  pronto: boolean
  lancamentos: Lancamento[]
  atalhos: Atalho[]
  erro: string | null
  /** Último envio de backup para fora do aparelho. */
  ultimoEnvio: number | null
  /** Gráfico escolhido nos relatórios. */
  grafico: string | null
}

export interface NovoLancamento {
  tipo: Tipo
  categoria: string
  valor: number
  pagamento: Pagamento
  descricao?: string
  /** Presente apenas em lançamento retroativo. */
  data?: Date
}

export interface Store {
  obter(): Estado
  inscrever(ouvinte: () => void): () => void
  iniciar(): Promise<void>
  adicionar(novo: NovoLancamento): Promise<{ ok: boolean; lancamento: Lancamento }>
  excluir(id: string): Promise<boolean>
  salvarAtalhos(atalhos: Atalho[]): Promise<boolean>
  restaurar(backup: Backup): Promise<boolean>
  registrarEnvio(): Promise<boolean>
  escolherGrafico(grafico: string): Promise<boolean>
  limparErro(): void
}

const ERRO_GRAVACAO =
  'Não foi possível salvar no aparelho. O lançamento está na tela, mas pode se perder ao fechar o app.'
const ERRO_LEITURA = 'Os dados gravados estavam ilegíveis e o app recomeçou do zero.'
const LIMITE_DESCRICAO = 60

export function criarStore(
  repositorio: Repositorio,
  opcoes: {
    agora?: () => number
    gerarId?: () => string
    /** Chamado após cada gravação bem-sucedida, para a cópia de segurança. */
    aoGravar?: (dados: DadosPersistidos) => void
  } = {},
): Store {
  const agora = opcoes.agora ?? (() => Date.now())
  const gerarId = opcoes.gerarId ?? (() => crypto.randomUUID())

  let estado: Estado = {
    pronto: false,
    lancamentos: [],
    atalhos: [],
    erro: null,
    ultimoEnvio: null,
    grafico: null,
  }
  const ouvintes = new Set<() => void>()

  function definir(parcial: Partial<Estado>): void {
    estado = { ...estado, ...parcial }
    for (const ouvinte of ouvintes) ouvinte()
  }

  /**
   * Aplica a mudança na tela e tenta gravar. Se a gravação falhar, a mudança
   * continua visível mas o erro é exposto — o app nunca reporta sucesso sem gravar.
   */
  async function aplicar(dados: DadosPersistidos): Promise<boolean> {
    definir({
      lancamentos: dados.lancamentos,
      atalhos: dados.atalhos,
      ultimoEnvio: dados.ultimoEnvio ?? null,
      grafico: dados.grafico ?? null,
      erro: null,
    })
    try {
      await repositorio.salvar(dados)
    } catch {
      definir({ erro: ERRO_GRAVACAO })
      return false
    }

    // A cópia é secundária: falhar nela não pode derrubar o lançamento.
    try {
      opcoes.aoGravar?.(dados)
    } catch {
      // Sem cópia desta vez. A próxima gravação tenta de novo.
    }
    return true
  }

  /** Estado atual no formato do repositório, para mutações parciais. */
  function comoDados(parcial: Partial<DadosPersistidos> = {}): DadosPersistidos {
    return {
      lancamentos: estado.lancamentos,
      atalhos: estado.atalhos,
      ultimoEnvio: estado.ultimoEnvio ?? undefined,
      grafico: estado.grafico ?? undefined,
      ...parcial,
    }
  }

  return {
    obter: () => estado,

    inscrever(ouvinte) {
      ouvintes.add(ouvinte)
      return () => { ouvintes.delete(ouvinte) }
    },

    async iniciar() {
      const carga = await repositorio.carregar()
      const precisaSemear = carga.atalhos.length === 0
      const atalhos = precisaSemear ? ATALHOS_PADRAO : carga.atalhos

      definir({
        pronto: true,
        lancamentos: carga.lancamentos,
        atalhos,
        ultimoEnvio: carga.ultimoEnvio ?? null,
        grafico: carga.grafico ?? null,
        erro: carga.corrompido ? ERRO_LEITURA : null,
      })

      if (precisaSemear) {
        try {
          await repositorio.salvar({
            lancamentos: carga.lancamentos,
            atalhos,
            ultimoEnvio: carga.ultimoEnvio,
            grafico: carga.grafico,
          })
        } catch {
          definir({ erro: ERRO_GRAVACAO })
        }
      }
    },

    async adicionar(novo) {
      const { descricao, data, ...resto } = novo
      const anotacao = descricao?.trim().slice(0, LIMITE_DESCRICAO)

      const lancamento: Lancamento = {
        ...resto,
        id: gerarId(),
        ts: data ? instanteDe(data) : agora(),
        // Chaves ausentes em vez de vazias: o que não foi informado não é gravado.
        ...(data ? { dataManual: true as const } : {}),
        ...(anotacao ? { descricao: anotacao } : {}),
      }

      const ok = await aplicar(comoDados({ lancamentos: [...estado.lancamentos, lancamento] }))
      return { ok, lancamento }
    },

    async excluir(id) {
      return aplicar(comoDados({ lancamentos: estado.lancamentos.filter((l) => l.id !== id) }))
    },

    async salvarAtalhos(atalhos) {
      return aplicar(comoDados({ atalhos }))
    },

    /** Substitui tudo. Mesclar exigiria decidir o que fazer com lançamentos
     * parecidos, e errar isso duplicaria faturamento sem ninguém perceber. */
    async restaurar(backup) {
      return aplicar(comoDados({
        lancamentos: backup.lancamentos,
        atalhos: backup.atalhos,
      }))
    },

    async registrarEnvio() {
      return aplicar(comoDados({ ultimoEnvio: agora() }))
    },

    async escolherGrafico(grafico) {
      return aplicar(comoDados({ grafico }))
    },

    limparErro() {
      definir({ erro: null })
    },
  }
}
