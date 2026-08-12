import { describe, expect, it } from 'vitest'
import { criarRepositorioMemoria } from '../dados/repositorio'
import { ATALHOS_PADRAO } from '../dominio/padroes'
import type { Lancamento } from '../dominio/tipos'
import { MARCA } from '../marca'
import { criarStore } from './store'

function relogioFixo() {
  let n = 0
  return {
    agora: () => 1_000 + n,
    gerarId: () => `id-${++n}`,
  }
}

const CORTE = {
  tipo: 'ganho',
  categoria: 'Corte',
  valor: 3500,
  pagamento: 'dinheiro',
} as const

describe('iniciar', () => {
  it('semeia os atalhos padrão quando não há nada gravado', async () => {
    const repo = criarRepositorioMemoria()
    const store = criarStore(repo, relogioFixo())
    await store.iniciar()

    expect(store.obter().pronto).toBe(true)
    expect(store.obter().atalhos).toEqual(ATALHOS_PADRAO)
    // A semeadura precisa ficar gravada, não só em memória.
    expect((await repo.carregar()).atalhos).toEqual(ATALHOS_PADRAO)
  })

  it('não sobrescreve atalhos já gravados', async () => {
    const meus = [
      { id: 'a', tipo: 'ganho' as const, rotulo: 'Degradê', valorPadrao: 4000, ordem: 0 },
    ]
    const store = criarStore(criarRepositorioMemoria({ atalhos: meus }), relogioFixo())
    await store.iniciar()
    expect(store.obter().atalhos).toEqual(meus)
  })

  it('avisa quando os dados gravados estavam ilegíveis', async () => {
    const repo = criarRepositorioMemoria({}, { corrompido: true })
    const store = criarStore(repo, relogioFixo())
    await store.iniciar()
    expect(store.obter().erro).toMatch(/ilegív/i)
  })
})

describe('adicionar', () => {
  it('grava o lançamento com id e horário', async () => {
    const repo = criarRepositorioMemoria()
    const store = criarStore(repo, relogioFixo())
    await store.iniciar()

    const { ok, lancamento } = await store.adicionar(CORTE)

    expect(ok).toBe(true)
    expect(lancamento).toEqual<Lancamento>({
      id: 'id-1',
      tipo: 'ganho',
      categoria: 'Corte',
      valor: 3500,
      pagamento: 'dinheiro',
      ts: 1_001,
    })
    expect(store.obter().lancamentos).toEqual([lancamento])
    expect((await repo.carregar()).lancamentos).toEqual([lancamento])
  })

  it('avisa os inscritos', async () => {
    const store = criarStore(criarRepositorioMemoria(), relogioFixo())
    await store.iniciar()

    let avisos = 0
    const cancelar = store.inscrever(() => { avisos += 1 })
    await store.adicionar(CORTE)
    expect(avisos).toBeGreaterThan(0)

    cancelar()
    await store.adicionar(CORTE)
    expect(avisos).toBe(1)
  })

  it('guarda a descrição aparada', async () => {
    const store = criarStore(criarRepositorioMemoria(), relogioFixo())
    await store.iniciar()

    const { lancamento } = await store.adicionar({ ...CORTE, descricao: '  filho do seu João  ' })

    expect(lancamento.descricao).toBe('filho do seu João')
  })

  it('não grava descrição vazia', async () => {
    const store = criarStore(criarRepositorioMemoria(), relogioFixo())
    await store.iniciar()

    const { lancamento } = await store.adicionar({ ...CORTE, descricao: '   ' })

    expect('descricao' in lancamento).toBe(false)
  })

  it('trunca descrição longa em 60 caracteres', async () => {
    const store = criarStore(criarRepositorioMemoria(), relogioFixo())
    await store.iniciar()

    const { lancamento } = await store.adicionar({ ...CORTE, descricao: 'a'.repeat(80) })

    expect(lancamento.descricao).toHaveLength(60)
  })

  it('usa a data escolhida e marca como manual', async () => {
    const store = criarStore(criarRepositorioMemoria(), relogioFixo())
    await store.iniciar()

    const { lancamento } = await store.adicionar({ ...CORTE, data: new Date(2026, 7, 11) })

    expect(lancamento.ts).toBe(new Date(2026, 7, 11, 12, 0, 0, 0).getTime())
    expect(lancamento.dataManual).toBe(true)
  })

  it('não marca como manual quando a data não é informada', async () => {
    const store = criarStore(criarRepositorioMemoria(), relogioFixo())
    await store.iniciar()

    const { lancamento } = await store.adicionar(CORTE)

    expect('dataManual' in lancamento).toBe(false)
    expect(lancamento.ts).toBe(1_001)
  })

  it('reporta falha de gravação sem perder o lançamento da tela', async () => {
    const repo = criarRepositorioMemoria({}, { falharAoSalvar: true })
    const store = criarStore(repo, relogioFixo())
    await store.iniciar()

    const { ok } = await store.adicionar(CORTE)

    expect(ok).toBe(false)
    expect(store.obter().erro).toMatch(/salvar/i)
    expect(store.obter().lancamentos).toHaveLength(1)
  })
})

describe('excluir', () => {
  it('remove o lançamento e persiste a remoção', async () => {
    const repo = criarRepositorioMemoria()
    const store = criarStore(repo, relogioFixo())
    await store.iniciar()
    const { lancamento } = await store.adicionar(CORTE)
    await store.adicionar({ ...CORTE, categoria: 'Barba' })

    expect(await store.excluir(lancamento.id)).toBe(true)

    expect(store.obter().lancamentos.map((l) => l.categoria)).toEqual(['Barba'])
    expect((await repo.carregar()).lancamentos).toHaveLength(1)
  })
})

describe('salvarAtalhos', () => {
  it('substitui a lista inteira e persiste', async () => {
    const repo = criarRepositorioMemoria()
    const store = criarStore(repo, relogioFixo())
    await store.iniciar()

    const novos = [
      { id: 'n1', tipo: 'ganho' as const, rotulo: 'Pezinho', valorPadrao: 1000, ordem: 0 },
    ]
    expect(await store.salvarAtalhos(novos)).toBe(true)
    expect(store.obter().atalhos).toEqual(novos)
    expect((await repo.carregar()).atalhos).toEqual(novos)
  })
})

describe('limparErro', () => {
  it('zera a mensagem de erro', async () => {
    const store = criarStore(criarRepositorioMemoria({}, { corrompido: true }), relogioFixo())
    await store.iniciar()
    expect(store.obter().erro).not.toBeNull()
    store.limparErro()
    expect(store.obter().erro).toBeNull()
  })
})

describe('restaurar', () => {
  it('substitui lançamentos e atalhos e persiste', async () => {
    const repo = criarRepositorioMemoria()
    const store = criarStore(repo, relogioFixo())
    await store.iniciar()
    await store.adicionar(CORTE)

    const novos = [
      { id: 'z', tipo: 'ganho' as const, rotulo: 'Pezinho', valorPadrao: 1000, ordem: 0 },
    ]
    const ok = await store.restaurar({
      app: MARCA.assinaturaBackup,
      versao: 1,
      gerado: '',
      lancamentos: [],
      atalhos: novos,
    })

    expect(ok).toBe(true)
    expect(store.obter().lancamentos).toEqual([])
    expect((await repo.carregar()).atalhos).toEqual(novos)
  })
})

describe('envio e preferências', () => {
  it('registra a data do último envio', async () => {
    const repo = criarRepositorioMemoria()
    const store = criarStore(repo, relogioFixo())
    await store.iniciar()

    expect(store.obter().ultimoEnvio).toBeNull()
    await store.registrarEnvio()

    // Sem lançamento antes, o contador do relógio de teste ainda está no início.
    expect(store.obter().ultimoEnvio).toBe(1_000)
    expect((await repo.carregar()).ultimoEnvio).toBe(1_000)
  })

  it('lembra o gráfico escolhido', async () => {
    const repo = criarRepositorioMemoria()
    const store = criarStore(repo, relogioFixo())
    await store.iniciar()

    await store.escolherGrafico('barras')

    expect(store.obter().grafico).toBe('barras')
    expect((await repo.carregar()).grafico).toBe('barras')
  })

  it('não perde os lançamentos ao registrar um envio', async () => {
    const store = criarStore(criarRepositorioMemoria(), relogioFixo())
    await store.iniciar()
    await store.adicionar(CORTE)

    await store.registrarEnvio()

    expect(store.obter().lancamentos).toHaveLength(1)
  })
})

describe('cópia de segurança', () => {
  it('avisa o interessado depois de cada gravação bem-sucedida', async () => {
    const copias: number[] = []
    const store = criarStore(criarRepositorioMemoria(), {
      ...relogioFixo(),
      aoGravar: (d) => copias.push(d.lancamentos.length),
    })
    await store.iniciar()
    await store.adicionar(CORTE)

    expect(copias.at(-1)).toBe(1)
  })

  it('não avisa quando a gravação falha', async () => {
    let avisos = 0
    const store = criarStore(criarRepositorioMemoria({}, { falharAoSalvar: true }), {
      ...relogioFixo(),
      aoGravar: () => { avisos += 1 },
    })
    await store.iniciar()
    await store.adicionar(CORTE)

    expect(avisos).toBe(0)
  })

  it('falha na cópia não derruba o lançamento', async () => {
    const store = criarStore(criarRepositorioMemoria(), {
      ...relogioFixo(),
      aoGravar: () => { throw new Error('sem permissão na pasta') },
    })
    await store.iniciar()

    const { ok } = await store.adicionar(CORTE)

    expect(ok).toBe(true)
    expect(store.obter().erro).toBeNull()
  })
})
