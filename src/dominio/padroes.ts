import type { Atalho } from './tipos'

/** Semeados na primeira execução. Totalmente editáveis nos Ajustes. */
export const ATALHOS_PADRAO: Atalho[] = [
  { id: 'p-corte', tipo: 'ganho', rotulo: 'Corte', valorPadrao: 3500, ordem: 0 },
  { id: 'p-barba', tipo: 'ganho', rotulo: 'Barba', valorPadrao: 2500, ordem: 1 },
  { id: 'p-corte-barba', tipo: 'ganho', rotulo: 'Corte + Barba', valorPadrao: 5500, ordem: 2 },
  { id: 'p-sobrancelha', tipo: 'ganho', rotulo: 'Sobrancelha', valorPadrao: 1500, ordem: 3 },
  { id: 'p-outro-ganho', tipo: 'ganho', rotulo: 'Outro', valorPadrao: 0, ordem: 4 },
  { id: 'p-produtos', tipo: 'gasto', rotulo: 'Produtos', valorPadrao: 0, ordem: 0 },
  { id: 'p-almoco', tipo: 'gasto', rotulo: 'Almoço', valorPadrao: 0, ordem: 1 },
  { id: 'p-energia', tipo: 'gasto', rotulo: 'Energia', valorPadrao: 0, ordem: 2 },
  { id: 'p-aluguel', tipo: 'gasto', rotulo: 'Aluguel', valorPadrao: 0, ordem: 3 },
  { id: 'p-outro-gasto', tipo: 'gasto', rotulo: 'Outro', valorPadrao: 0, ordem: 4 },
]
