import { formatar } from '../dominio/dinheiro'

export interface LinhaBarra {
  chave: string
  rotulo: string
  quantidade: number
  valor: number
  cor: string
}

export function Barras({
  linhas,
  onSelecionar,
}: {
  linhas: LinhaBarra[]
  onSelecionar: (rotulo: string) => void
}) {
  const maior = Math.max(...linhas.map((l) => l.valor), 1)

  return (
    <div>
      {linhas.map((l) => (
        <button key={l.chave} className="barra-linha" onClick={() => onSelecionar(l.rotulo)}>
          <span className="barra-topo">
            <span className="nome">{l.rotulo}</span>
            <span className="qtd">{l.quantidade}×</span>
            <span className="val">{formatar(l.valor)}</span>
          </span>
          <span className="trilho">
            <span
              className="preenche"
              style={{ width: `${(l.valor / maior) * 100}%`, background: l.cor }}
            />
          </span>
        </button>
      ))}
    </div>
  )
}
