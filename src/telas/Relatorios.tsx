import { useMemo, useRef, useState } from 'react'
import { Barras } from '../componentes/Barras'
import { corDoServico } from '../componentes/graficos'
import { LinhaDoDia } from '../componentes/LinhaDoDia'
import { ListaServicos } from '../componentes/ListaServicos'
import { Rosca } from '../componentes/Rosca'
import { formatar } from '../dominio/dinheiro'
import type { Granularidade } from '../dominio/periodo'
import {
  contarDias,
  deCampoData,
  deslocar,
  filtrar,
  intervaloDe,
  intervaloEntre,
  paraCampoData,
  resumir,
  rotularPeriodo,
} from '../dominio/periodo'
import type { Filtro } from '../dominio/serie'
import { aplicarFiltro, serieDiaria } from '../dominio/serie'
import type { Lancamento, Pagamento } from '../dominio/tipos'
import type { Store } from '../estado/store'
import { useEstado } from '../estado/useEstado'

type Modo = Granularidade | 'escolher'
type Grafico = 'rosca' | 'barras' | 'linha'

const ABAS: { valor: Modo; rotulo: string }[] = [
  { valor: 'dia', rotulo: 'Dia' },
  { valor: 'semana', rotulo: 'Semana' },
  { valor: 'mes', rotulo: 'Mês' },
  { valor: 'escolher', rotulo: 'Escolher' },
]

const GRAFICOS: { valor: Grafico; rotulo: string }[] = [
  { valor: 'rosca', rotulo: 'Rosca' },
  { valor: 'barras', rotulo: 'Barras' },
  { valor: 'linha', rotulo: 'Linha do dia' },
]

const NOME_PAGAMENTO: Record<Pagamento, string> = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  cartao: 'Cartão',
}

function doisDigitos(n: number): string {
  return String(n).padStart(2, '0')
}

function diaDe(ts: number): string {
  const d = new Date(ts)
  return `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}`
}

function horaDe(ts: number): string {
  const d = new Date(ts)
  return `${diaDe(ts)} ${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`
}

export function Relatorios({ store, onVoltar }: { store: Store; onVoltar: () => void }) {
  const estado = useEstado(store)
  const [modo, setModo] = useState<Modo>('dia')
  const [referencia, setReferencia] = useState(() => new Date())
  const [de, setDe] = useState(() => new Date())
  const [ate, setAte] = useState(() => new Date())
  const [filtro, setFiltro] = useState<Filtro>({ categoria: null, pagamento: null })
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  const grafico = (estado.grafico ?? 'rosca') as Grafico

  const intervalo = useMemo(
    () => (modo === 'escolher' ? intervaloEntre(de, ate) : intervaloDe(modo, referencia)),
    [modo, referencia, de, ate],
  )

  const doPeriodo = useMemo(
    () => filtrar(estado.lancamentos, intervalo),
    [estado.lancamentos, intervalo],
  )

  // A composição por serviço ignora o filtro: é ela que oferece o filtro.
  const resumoCompleto = useMemo(() => resumir(doPeriodo), [doPeriodo])

  // Os totais e a lista respondem ao filtro. Um total que o ignora faz o dono
  // ler um número errado achando que é o do período.
  const filtrados = useMemo(() => aplicarFiltro(doPeriodo, filtro), [doPeriodo, filtro])
  const resumo = useMemo(() => resumir(filtrados), [filtrados])
  const lista = useMemo(() => [...filtrados].sort((a, b) => b.ts - a.ts), [filtrados])
  const serie = useMemo(() => serieDiaria(filtrados, intervalo), [filtrados, intervalo])

  const ehPeriodoAtual = intervalo.fim > Date.now()
  const temFiltro = filtro.categoria !== null || filtro.pagamento !== null

  /** Ordem do atalho de mesmo nome, para a cor não vir do ranking. */
  const ordemDoServico = useMemo(() => {
    const mapa = new Map<string, number>()
    for (const a of estado.atalhos) if (!mapa.has(a.rotulo)) mapa.set(a.rotulo, a.ordem)
    return mapa
  }, [estado.atalhos])

  const servicos = useMemo(
    () =>
      resumoCompleto.porCategoria
        .filter((c) => c.tipo === 'ganho')
        .map((c) => ({
          chave: c.categoria,
          rotulo: c.categoria,
          quantidade: c.quantidade,
          valor: c.total,
          cor: corDoServico(ordemDoServico.get(c.categoria) ?? 0),
        })),
    [resumoCompleto, ordemDoServico],
  )

  const gastos = useMemo(
    () => resumoCompleto.porCategoria.filter((c) => c.tipo === 'gasto'),
    [resumoCompleto],
  )

  function alternarCategoria(rotulo: string) {
    setFiltro((f) => ({ ...f, categoria: f.categoria === rotulo ? null : rotulo }))
  }

  function alternarPagamento(p: Pagamento) {
    setFiltro((f) => ({ ...f, pagamento: f.pagamento === p ? null : p }))
  }

  /** Ao entrar na aba livre, herda o período que estava sendo visto. */
  function trocarModo(novo: Modo) {
    if (novo === 'escolher' && modo !== 'escolher') {
      const atual = intervaloDe(modo, referencia)
      const ultimoDia = new Date(atual.fim)
      ultimoDia.setDate(ultimoDia.getDate() - 1)
      setDe(new Date(atual.inicio))
      setAte(ultimoDia)
    }
    setModo(novo)
  }

  /** Datas invertidas são impossíveis: uma empurra a outra. */
  function mudarDe(texto: string) {
    const nova = deCampoData(texto)
    setDe(nova)
    if (nova > ate) setAte(nova)
  }

  function mudarAte(texto: string) {
    const nova = deCampoData(texto)
    setAte(nova)
    if (nova < de) setDe(nova)
  }

  function pressionar(lancamento: Lancamento) {
    temporizador.current = setTimeout(() => {
      const texto = `Excluir ${lancamento.categoria} de ${formatar(lancamento.valor)}?`
      if (window.confirm(texto)) void store.excluir(lancamento.id)
    }, 500)
  }

  function soltar() {
    if (temporizador.current) clearTimeout(temporizador.current)
    temporizador.current = null
  }

  return (
    <div className="tela">
      <div className="barra">
        <button className="icone" onClick={onVoltar} aria-label="Voltar">
          ←
        </button>
        <span className="barra-titulo">Relatórios</span>
        <span className="icone" />
      </div>

      <div className="abas">
        {ABAS.map((aba) => (
          <button
            key={aba.valor}
            aria-pressed={modo === aba.valor}
            onClick={() => trocarModo(aba.valor)}
          >
            {aba.rotulo}
          </button>
        ))}
      </div>

      {modo === 'escolher' ? (
        <>
          <div className="intervalo">
            <label className="campo-data">
              <span>De</span>
              <input
                type="date"
                value={paraCampoData(de)}
                onChange={(e) => mudarDe(e.target.value)}
              />
            </label>
            <label className="campo-data">
              <span>Até</span>
              <input
                type="date"
                value={paraCampoData(ate)}
                onChange={(e) => mudarAte(e.target.value)}
              />
            </label>
          </div>
          <div className="duracao">
            {contarDias(intervalo)} {contarDias(intervalo) === 1 ? 'dia' : 'dias'}
          </div>
        </>
      ) : (
        <div className="periodo">
          <button
            onClick={() => setReferencia(deslocar(modo, referencia, -1))}
            aria-label="Período anterior"
          >
            ‹
          </button>
          <span className="periodo-nome">
            {rotularPeriodo(modo, referencia, new Date())}
          </span>
          <button
            onClick={() => setReferencia(deslocar(modo, referencia, 1))}
            disabled={ehPeriodoAtual}
            aria-label="Próximo período"
          >
            ›
          </button>
        </div>
      )}

      {temFiltro && (
        <div className="chips">
          {filtro.categoria && (
            <button
              className="chip-filtro"
              onClick={() => setFiltro((f) => ({ ...f, categoria: null }))}
            >
              <span>{filtro.categoria}</span>
              <span className="x">✕</span>
            </button>
          )}
          {filtro.pagamento && (
            <button
              className="chip-filtro"
              onClick={() => setFiltro((f) => ({ ...f, pagamento: null }))}
            >
              <span>{NOME_PAGAMENTO[filtro.pagamento]}</span>
              <span className="x">✕</span>
            </button>
          )}
        </div>
      )}

      <div className="totais">
        <div className="total">
          <div className="total-rotulo">Entradas</div>
          <div className="total-valor entrada">{formatar(resumo.entradas)}</div>
        </div>
        <div className="total">
          <div className="total-rotulo">Serviços</div>
          <div className="total-valor">{resumo.quantidade}</div>
        </div>
        <div className="total">
          <div className="total-rotulo">Ticket</div>
          <div className="total-valor">{formatar(resumo.ticketMedio)}</div>
        </div>
      </div>

      <div className="rolagem">
        {doPeriodo.length === 0 ? (
          <div className="vazio">
            Nenhum lançamento neste período.
            <br />
            {modo === 'escolher'
              ? 'Ajuste as datas acima.'
              : 'Use as setas para procurar outro dia.'}
          </div>
        ) : (
          <>
            <div className="seletor-grafico">
              <span className="rot">Gráfico</span>
              <select
                value={grafico}
                onChange={(e) => void store.escolherGrafico(e.target.value)}
                aria-label="Escolher gráfico"
              >
                {GRAFICOS.map((g) => (
                  <option key={g.valor} value={g.valor}>
                    {g.rotulo}
                  </option>
                ))}
              </select>
            </div>

            {grafico === 'rosca' && servicos.length > 0 && (
              <Rosca
                fatias={servicos.map((s) => ({
                  chave: s.chave,
                  rotulo: s.rotulo,
                  valor: s.valor,
                  cor: s.cor,
                }))}
                total={resumoCompleto.entradas}
                quantidade={resumoCompleto.quantidade}
              />
            )}

            {grafico === 'linha' && <LinhaDoDia serie={serie} />}

            {servicos.length > 0 && (
              <div className="bloco">
                <div className="secao">Por serviço · toque para filtrar</div>
                {grafico === 'barras' ? (
                  <Barras linhas={servicos} onSelecionar={alternarCategoria} />
                ) : (
                  <ListaServicos
                    itens={servicos}
                    ativo={filtro.categoria}
                    onSelecionar={alternarCategoria}
                  />
                )}
              </div>
            )}

            {gastos.length > 0 && (
              <div className="bloco">
                <div className="secao">Gastos</div>
                {gastos.map((c) => (
                  <button
                    key={c.categoria}
                    className={`item-legenda ${filtro.categoria === c.categoria ? 'ativo' : ''}`}
                    onClick={() => alternarCategoria(c.categoria)}
                    aria-pressed={filtro.categoria === c.categoria}
                  >
                    <span className="nome">{c.categoria}</span>
                    <span className="qtd">{c.quantidade}×</span>
                    <span className="val saida">−{formatar(c.total)}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="bloco">
              <div className="secao">Forma de pagamento · toque para filtrar</div>
              {resumoCompleto.porPagamento.map((p) => (
                <button
                  key={p.pagamento}
                  className={`item-legenda ${filtro.pagamento === p.pagamento ? 'ativo' : ''}`}
                  onClick={() => alternarPagamento(p.pagamento)}
                  aria-pressed={filtro.pagamento === p.pagamento}
                >
                  <span className="nome">{NOME_PAGAMENTO[p.pagamento]}</span>
                  <span className="val" style={{ fontWeight: 600, fontSize: 13 }}>
                    entrou {formatar(p.entradas)} · saiu {formatar(p.saidas)}
                  </span>
                </button>
              ))}
            </div>

            <div className="bloco">
              <div className="secao">
                {lista.length} {lista.length === 1 ? 'lançamento' : 'lançamentos'} · segure
                para excluir
              </div>
              {lista.map((l) => (
                <div
                  className="linha"
                  key={l.id}
                  onPointerDown={() => pressionar(l)}
                  onPointerUp={soltar}
                  onPointerLeave={soltar}
                  onPointerCancel={soltar}
                >
                  <span>
                    <span className="linha-nome">{l.categoria}</span>
                    <div className="linha-detalhe">
                      {l.dataManual ? `${diaDe(l.ts)} · data manual` : horaDe(l.ts)} ·{' '}
                      {NOME_PAGAMENTO[l.pagamento]}
                    </div>
                    {l.descricao && <div className="linha-detalhe">{l.descricao}</div>}
                  </span>
                  <span className={`linha-valor ${l.tipo === 'ganho' ? 'entrada' : 'saida'}`}>
                    {l.tipo === 'ganho' ? '+' : '−'}
                    {formatar(l.valor)}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
