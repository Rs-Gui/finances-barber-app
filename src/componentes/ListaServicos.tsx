import { formatar } from '../dominio/dinheiro'

export interface ItemServico {
  chave: string
  rotulo: string
  quantidade: number
  valor: number
  cor?: string
}

/**
 * Legenda dos gráficos e filtro ao mesmo tempo. Serve como legenda obrigatória
 * (identidade nunca só por cor) e como alvo de toque para filtrar.
 */
export function ListaServicos({
  itens,
  ativo,
  onSelecionar,
}: {
  itens: ItemServico[]
  ativo: string | null
  onSelecionar: (rotulo: string) => void
}) {
  return (
    <div className="legenda-grafico">
      {itens.map((i) => (
        <button
          key={i.chave}
          className={`item-legenda ${ativo === i.rotulo ? 'ativo' : ''}`}
          onClick={() => onSelecionar(i.rotulo)}
          aria-pressed={ativo === i.rotulo}
        >
          {i.cor && <span className="marca-cor" style={{ background: i.cor }} />}
          <span className="nome">{i.rotulo}</span>
          <span className="qtd">{i.quantidade}×</span>
          <span className="val">{formatar(i.valor)}</span>
        </button>
      ))}
    </div>
  )
}
