/**
 * Testes de fumaça: garantem que cada tela monta e mostra o essencial.
 *
 * Não são testes de interface — não simulam toques nem verificam layout. Existem
 * porque o APK é instalado num aparelho que não temos aqui, e uma tela que
 * quebra ao montar apareceria como app em branco, sem nenhum sinal antes.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { criarRepositorioMemoria } from '../dados/repositorio'
import { ATALHOS_PADRAO } from '../dominio/padroes'
import type { Lancamento } from '../dominio/tipos'
import { criarStore, type Store } from '../estado/store'
import { Ajustes } from './Ajustes'
import { Inicio } from './Inicio'
import { Relatorios } from './Relatorios'

afterEach(cleanup)

function lancamentoDeHoje(parcial: Partial<Lancamento> = {}): Lancamento {
  return {
    id: 'l1',
    tipo: 'ganho',
    categoria: 'Corte',
    valor: 3500,
    pagamento: 'dinheiro',
    ts: Date.now(),
    ...parcial,
  }
}

async function storePronto(
  lancamentos: Lancamento[] = [],
  opcoes: { falharAoSalvar?: boolean; grafico?: string } = {},
): Promise<Store> {
  const store = criarStore(
    criarRepositorioMemoria(
      { lancamentos, atalhos: ATALHOS_PADRAO, grafico: opcoes.grafico },
      opcoes,
    ),
  )
  await store.iniciar()
  return store
}

const nada = () => {}

describe('Inicio', () => {
  it('mostra o saldo do dia e os atalhos de ganho', async () => {
    const store = await storePronto([
      lancamentoDeHoje(),
      lancamentoDeHoje({ id: 'l2', tipo: 'gasto', categoria: 'Produtos', valor: 1000 }),
    ])

    const { container } = render(
      <Inicio store={store} onAbrirRelatorios={nada} onAbrirAjustes={nada} />,
    )

    // 3500 de ganho menos 1000 de gasto. Consultado pelo saldo, e não pelo
    // texto solto, porque "R$ 25,00" também é o preço da Barba no grid.
    expect(container.querySelector('.saldo')?.textContent).toBe('R$ 25,00')
    expect(screen.getByText('Entrou R$ 35,00')).toBeDefined()
    expect(screen.getByText('Corte')).toBeDefined()
    expect(screen.getByText('Corte + Barba')).toBeDefined()
  })

  it('abre sem lançamento nenhum', async () => {
    const store = await storePronto()

    const { container } = render(
      <Inicio store={store} onAbrirRelatorios={nada} onAbrirAjustes={nada} />,
    )

    expect(container.querySelector('.saldo')?.textContent).toBe('R$ 0,00')
    // Sem movimento, a barra-poste não tem segmento nenhum.
    expect(container.querySelectorAll('.poste-entrada, .poste-saida')).toHaveLength(0)
  })
})

describe('Relatorios', () => {
  it('mostra os totais do dia e a lista', async () => {
    const store = await storePronto([lancamentoDeHoje({ descricao: 'filho do seu João' })])

    const { container } = render(<Relatorios store={store} onVoltar={nada} />)

    expect(screen.getByText('Hoje')).toBeDefined()
    expect(screen.getByText(/Por serviço/)).toBeDefined()
    expect(screen.getByText('filho do seu João')).toBeDefined()
    expect(container.querySelector('.total-valor.entrada')?.textContent).toBe('R$ 35,00')
    // O sinal só aparece na linha do lançamento; a composição por serviço
    // mostra o valor limpo, porque ali tudo é entrada.
    expect(screen.getAllByText('+R$ 35,00')).toHaveLength(1)
    // "R$ 35,00" também está no cartão de Entradas, então a consulta é pela linha.
    expect(container.querySelector('.item-legenda .val')?.textContent).toBe('R$ 35,00')
  })

  it('filtra ao tocar num serviço e os totais acompanham', async () => {
    const store = await storePronto([
      lancamentoDeHoje({ id: 'a', categoria: 'Corte', valor: 3500 }),
      lancamentoDeHoje({ id: 'b', categoria: 'Corte', valor: 3500 }),
      lancamentoDeHoje({ id: 'c', categoria: 'Barba', valor: 2500 }),
    ])

    const { container } = render(<Relatorios store={store} onVoltar={nada} />)
    expect(container.querySelector('.total-valor.entrada')?.textContent).toBe('R$ 95,00')

    const itens = Array.from(container.querySelectorAll('.item-legenda'))
    const corte = itens.find((el) => el.textContent?.startsWith('Corte'))
    fireEvent.click(corte as Element)

    // Um total que ignorasse o filtro faria o dono ler o número errado.
    expect(container.querySelector('.total-valor.entrada')?.textContent).toBe('R$ 70,00')
    expect(screen.getByText('2 lançamentos · segure para excluir')).toBeDefined()
  })

  it('soma o período escolhido, com o dia final inteiro', async () => {
    const store = await storePronto([
      lancamentoDeHoje({ id: 'a', valor: 3500, ts: new Date(2026, 7, 1, 9).getTime() }),
      lancamentoDeHoje({ id: 'b', valor: 2500, ts: new Date(2026, 7, 15, 23, 30).getTime() }),
      lancamentoDeHoje({ id: 'c', valor: 9900, ts: new Date(2026, 7, 16, 1).getTime() }),
    ])

    const { container } = render(<Relatorios store={store} onVoltar={nada} />)
    fireEvent.click(screen.getByText('Escolher'))
    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-08-01' } })
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-08-15' } })

    // 35 + 25; o lançamento do dia 16 fica de fora.
    expect(container.querySelector('.total-valor.entrada')?.textContent).toBe('R$ 60,00')
    expect(screen.getByText('15 dias')).toBeDefined()
  })

  it('marca o lançamento retroativo em vez de mostrar hora', async () => {
    const store = await storePronto([
      lancamentoDeHoje({ id: 'a', dataManual: true, ts: new Date().setHours(12, 0, 0, 0) }),
    ])

    render(<Relatorios store={store} onVoltar={nada} />)

    expect(screen.getByText(/data manual/)).toBeDefined()
  })

  it('a linha do dia nomeia o dia e mostra o valor dele', async () => {
    const store = await storePronto(
      [
        lancamentoDeHoje({ id: 'a', valor: 3500, ts: new Date(2026, 7, 3, 10).getTime() }),
        lancamentoDeHoje({ id: 'b', valor: 9900, ts: new Date(2026, 7, 20, 10).getTime() }),
      ],
      { grafico: 'linha' },
    )

    const { container } = render(<Relatorios store={store} onVoltar={nada} />)
    fireEvent.click(screen.getByText('Escolher'))
    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-08-01' } })
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-08-31' } })

    // Abre no melhor dia: 20/08 foi uma quinta.
    expect(container.querySelector('.leitura-data')?.textContent).toBe('qui 20/08')
    expect(container.querySelector('.leitura-valor')?.textContent).toBe('R$ 99,00')

    // O eixo dá a referência das pontas sem rotular os 31 dias.
    const marcas = Array.from(container.querySelectorAll('.marca-eixo')).map(
      (m) => m.textContent,
    )
    expect(marcas[0]).toBe('01/08')
    expect(marcas.at(-1)).toBe('31/08')
  })

  it('mostra o estado vazio quando o período não tem movimento', async () => {
    const store = await storePronto()

    render(<Relatorios store={store} onVoltar={nada} />)

    expect(screen.getByText(/Nenhum lançamento neste período/)).toBeDefined()
  })
})

describe('Ajustes', () => {
  it('mostra o bloco de backup', async () => {
    const store = await storePronto()

    render(<Ajustes store={store} onVoltar={nada} />)

    expect(screen.getByText('Backup')).toBeDefined()
    expect(screen.getByText('Enviar backup')).toBeDefined()
    expect(screen.getByText('Restaurar backup')).toBeDefined()
    expect(screen.getByText('Nenhum ainda')).toBeDefined()
  })

  it('recusa um arquivo que não é backup do app', async () => {
    const store = await storePronto()
    render(<Ajustes store={store} onVoltar={nada} />)

    const arquivo = new File(['{"app":"outro"}'], 'x.json', { type: 'application/json' })
    const campo = document.querySelector('input[type="file"]') as HTMLInputElement
    fireEvent.change(campo, { target: { files: [arquivo] } })

    expect(await screen.findByText(/não é um backup/)).toBeDefined()
  })

  it('lista os atalhos existentes para edição', async () => {
    const store = await storePronto()

    render(<Ajustes store={store} onVoltar={nada} />)

    expect(screen.getByText('Ganhos')).toBeDefined()
    expect(screen.getByText('Gastos')).toBeDefined()
    expect(screen.getByDisplayValue('Corte')).toBeDefined()
    expect(screen.getByDisplayValue('35,00')).toBeDefined()
  })

  it('confirma no botão e volta para o início depois de salvar', async () => {
    const store = await storePronto()
    const voltar = vi.fn()

    render(<Ajustes store={store} onVoltar={voltar} />)
    fireEvent.click(screen.getByText('Salvar'))

    // O botão confirma antes de sair, para o toque não parecer ignorado.
    await screen.findByText('Salvo')
    await waitFor(() => expect(voltar).toHaveBeenCalledTimes(1), { timeout: 2000 })
  })

  it('não sai da tela quando a gravação falha', async () => {
    const store = await storePronto([], { falharAoSalvar: true })
    const voltar = vi.fn()

    render(<Ajustes store={store} onVoltar={voltar} />)
    fireEvent.click(screen.getByText('Salvar'))

    await screen.findByText('Não foi possível salvar no aparelho.')
    expect(voltar).not.toHaveBeenCalled()
    expect(screen.getByText('Salvar')).toBeDefined()
  })
})
