import { useEffect, useState } from 'react'
import { formatar } from '../dominio/dinheiro'
import { marcasDoEixo, type PontoDiario } from '../dominio/serie'

const LARGURA = 300
const ALTURA = 92
const MARGEM_X = 8
const TOPO = 10
const BASE = 16

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

function rotularDia(ts: number): string {
  const d = new Date(ts)
  const dia = String(d.getDate()).padStart(2, '0')
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  return `${DIAS[d.getDay()]} ${dia}/${mes}`
}

export function LinhaDoDia({ serie }: { serie: PontoDiario[] }) {
  const maior = Math.max(...serie.map((p) => p.entradas), 0)
  const iPico = serie.findIndex((p) => p.entradas === maior)
  const [selecionado, setSelecionado] = useState(iPico)

  // Trocar de período redesenha a série: a seleção volta para o pico novo.
  useEffect(() => {
    setSelecionado(iPico)
  }, [iPico, serie.length])

  if (serie.length < 2 || maior <= 0) return null

  const x = (i: number) => MARGEM_X + (i * (LARGURA - 2 * MARGEM_X)) / (serie.length - 1)
  const y = (v: number) => ALTURA - BASE - (v / maior) * (ALTURA - TOPO - BASE)

  const pontos = serie.map((p, i) => `${x(i).toFixed(1)},${y(p.entradas).toFixed(1)}`).join(' ')
  const marcas = marcasDoEixo(serie)
  const atual = serie[Math.min(selecionado, serie.length - 1)] ?? serie[iPico]

  /** Converte o toque em índice do dia, respeitando a escala do viewBox. */
  function escolherPorToque(evento: React.PointerEvent<SVGSVGElement>) {
    const caixa = evento.currentTarget.getBoundingClientRect()
    if (caixa.width === 0) return
    const proporcao = (evento.clientX - caixa.left) / caixa.width
    const emViewBox = proporcao * LARGURA
    const passo = (LARGURA - 2 * MARGEM_X) / (serie.length - 1)
    const indice = Math.round((emViewBox - MARGEM_X) / passo)
    setSelecionado(Math.max(0, Math.min(serie.length - 1, indice)))
  }

  return (
    <div className="linha-bloco">
      <div className="leitura-dia">
        <span className="leitura-data">{rotularDia(atual.dia)}</span>
        <span className="leitura-valor">{formatar(atual.entradas)}</span>
      </div>

      <svg
        className="linha-tempo"
        viewBox={`0 0 ${LARGURA} ${ALTURA}`}
        role="img"
        aria-label={`Entradas por dia. ${rotularDia(atual.dia)}: ${formatar(atual.entradas)}`}
        onPointerDown={escolherPorToque}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') escolherPorToque(e)
        }}
      >
        <line
          x1={MARGEM_X}
          y1={ALTURA - BASE}
          x2={LARGURA - MARGEM_X}
          y2={ALTURA - BASE}
          stroke="#35302b"
          strokeWidth="1"
        />

        {/* Guia do dia selecionado, atrás da linha para não competir com ela. */}
        <line
          x1={x(selecionado)}
          y1={TOPO - 4}
          x2={x(selecionado)}
          y2={ALTURA - BASE}
          stroke="#35302b"
          strokeWidth="1"
        />

        <polyline
          points={pontos}
          fill="none"
          stroke="#e1a948"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        <circle
          cx={x(selecionado)}
          cy={y(atual.entradas)}
          r="4.5"
          fill="#f9c87b"
          stroke="#1c1a18"
          strokeWidth="2"
        />

        {marcas.map((m) => (
          <text
            key={m.indice}
            x={x(m.indice)}
            y={ALTURA - 3}
            textAnchor={
              m.indice === 0 ? 'start' : m.indice === serie.length - 1 ? 'end' : 'middle'
            }
            className="marca-eixo"
          >
            {m.rotulo}
          </text>
        ))}
      </svg>

      <div className="dica-grafico">Toque no gráfico para ver outro dia</div>
    </div>
  )
}
