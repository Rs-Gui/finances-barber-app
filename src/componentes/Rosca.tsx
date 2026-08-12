import { formatar } from '../dominio/dinheiro'
import { cabeRotulo, corDoTexto, FONTE_ROTULO, tamanhoDoTotal } from './graficos'

const CENTRO = 100
const RAIO = 78
/**
 * Espessura do anel. Precisa acomodar o rótulo dentro da faixa; abaixo disso o
 * texto encosta nas bordas.
 */
const ESPESSURA = 16
const CIRCUNFERENCIA = 2 * Math.PI * RAIO
/** Vão entre fatias, para elas não se fundirem numa mancha só. */
const VAO = 2
/** Fatia mínima visível: sem isso, 0,4% some e quebra a correspondência com a legenda. */
const MINIMO = 1.5

export interface FatiaRosca {
  chave: string
  rotulo: string
  valor: number
  cor: string
}

function ponto(anguloGraus: number, raio: number) {
  const rad = ((anguloGraus - 90) * Math.PI) / 180
  return {
    x: CENTRO + raio * Math.cos(rad),
    y: CENTRO + raio * Math.sin(rad),
  }
}

/**
 * Arco na linha do meio da faixa, usado como trilho do texto.
 *
 * Nas fatias da metade de baixo o arco é desenhado ao contrário: seguindo o
 * sentido normal, o texto sairia de cabeça para baixo.
 */
function trilho(inicio: number, fim: number, inverter: boolean): string {
  const a = inverter ? fim : inicio
  const b = inverter ? inicio : fim
  const p0 = ponto(a, RAIO)
  const p1 = ponto(b, RAIO)
  const arcoGrande = Math.abs(fim - inicio) > 180 ? 1 : 0
  return `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A ${RAIO} ${RAIO} 0 ${arcoGrande} ${
    inverter ? 0 : 1
  } ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`
}

export function Rosca({
  fatias,
  total,
  quantidade,
}: {
  fatias: FatiaRosca[]
  total: number
  quantidade: number
}) {
  const soma = fatias.reduce((acc, f) => acc + f.valor, 0)
  if (soma <= 0) return null

  let percorrido = 0
  const arcos = fatias.map((f) => {
    const comprimento = (f.valor / soma) * CIRCUNFERENCIA
    // Uma fatia de volta inteira degenera o arco: 359,9° desenha o mesmo anel.
    const graus = Math.min((f.valor / soma) * 360, 359.9)
    const anguloInicial = (percorrido / CIRCUNFERENCIA) * 360
    const meio = anguloInicial + graus / 2

    const arco = {
      ...f,
      traco: Math.max(comprimento - VAO, MINIMO),
      inicio: percorrido,
      anguloInicial,
      anguloFinal: anguloInicial + graus,
      // Entre 90° e 270° a fatia está na metade de baixo do anel.
      inverter: meio > 90 && meio < 270,
      comprimento,
    }
    percorrido += comprimento
    return arco
  })

  return (
    <svg
      className="rosca"
      viewBox="0 0 200 200"
      role="img"
      aria-label={`Composição das entradas: ${formatar(total)} em ${quantidade} serviços`}
    >
      <defs>
        {arcos.map((a) =>
          cabeRotulo(a.rotulo, a.comprimento) ? (
            <path
              key={`t-${a.chave}`}
              id={`trilho-${a.chave}`}
              d={trilho(a.anguloInicial, a.anguloFinal, a.inverter)}
              fill="none"
            />
          ) : null,
        )}
      </defs>

      <g transform={`rotate(-90 ${CENTRO} ${CENTRO})`} fill="none" strokeWidth={ESPESSURA}>
        {arcos.map((a) => (
          <circle
            key={a.chave}
            cx={CENTRO}
            cy={CENTRO}
            r={RAIO}
            stroke={a.cor}
            strokeDasharray={`${a.traco.toFixed(1)} ${CIRCUNFERENCIA.toFixed(1)}`}
            strokeDashoffset={`-${a.inicio.toFixed(1)}`}
          />
        ))}
      </g>

      {/* O rótulo só entra quando cabe inteiro; a legenda cobre o resto. */}
      {arcos.map((a) =>
        cabeRotulo(a.rotulo, a.comprimento) ? (
          <text
            key={`r-${a.chave}`}
            fontSize={FONTE_ROTULO}
            fontWeight="700"
            fill={corDoTexto(a.cor)}
            dominantBaseline="middle"
          >
            <textPath href={`#trilho-${a.chave}`} startOffset="50%" textAnchor="middle">
              {a.rotulo}
            </textPath>
          </text>
        ) : null,
      )}

      <text
        className="rosca-total"
        x={CENTRO}
        y="98"
        textAnchor="middle"
        fontSize={tamanhoDoTotal(formatar(total))}
      >
        {formatar(total)}
      </text>
      <text className="rosca-sub" x={CENTRO} y="118" textAnchor="middle">
        {quantidade} {quantidade === 1 ? 'SERVIÇO' : 'SERVIÇOS'}
      </text>
    </svg>
  )
}
