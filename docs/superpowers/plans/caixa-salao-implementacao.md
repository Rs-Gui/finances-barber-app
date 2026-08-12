# Caixa da Salão — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar um APK Android que registra ganhos e gastos de uma salão em dois toques e mostra relatórios por dia, semana e mês, com os dados salvos no próprio aparelho.

**Architecture:** App web em React/TypeScript empacotado como aplicativo Android nativo pelo Capacitor. As camadas de domínio (dinheiro, períodos) e de estado não conhecem React nem Capacitor, e por isso rodam nos testes sem navegador nem emulador. A persistência fica atrás de uma interface `Repositorio` com duas implementações: uma nativa (Capacitor Preferences) e uma em memória para os testes.

**Tech Stack:** Node 20, Vite, React 19, TypeScript, Vitest, Capacitor 7 (`@capacitor/preferences`, `@capacitor/share`, `@capacitor/filesystem`), JDK 17, Android SDK 35.

## Global Constraints

- Diretório do projeto: `/home/guilherme_rodrigues/persona_projects/barber`. Já é um repositório git com um commit.
- Todo valor monetário trafega e é armazenado como **inteiro em centavos**. Ponto flutuante para dinheiro é proibido em qualquer camada.
- Idioma de toda a interface e de todo identificador de código: **português**. Sem mistura com inglês em nomes de arquivos, funções ou tipos.
- Semana começa na **segunda-feira** e termina no domingo. Mês é o mês do calendário. Dia é 00:00–23:59 no fuso local do aparelho.
- Nenhum módulo em `src/dominio/` pode importar React, Capacitor ou qualquer coisa de `src/dados/`, `src/estado/`, `src/telas/`.
- Testes só em `src/dominio/`, `src/dados/csv.ts` e `src/estado/`. Nada de teste de interface.
- Datas e ids em código testável entram por injeção (`agora`, `gerarId`), nunca por chamada direta a `Date.now()`/`crypto.randomUUID()` dentro da lógica.
- `applicationId` do Android: `o `appId` de `marca.json``. Nome exibido: `o nome de marca.json`.
- O toolchain (JDK 17 + Android SDK) é carregado com `source ~/.local/android-toolchain/env.sh` antes de qualquer comando de build Android.

---

## Estrutura de arquivos

| Arquivo | Responsabilidade |
|---|---|
| `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html` | Configuração do projeto |
| `src/main.tsx` | Ponto de entrada: monta o React, inicia o store e esconde o splash nativo |
| `scripts/aplicar-marca.mjs` | Gera marca, splash e ícone a partir de `o logo indicado em marca.json` |
| `public/marca.png` | Marca recortada, usada na tela de abertura |
| `src/App.tsx` | Alterna entre as três telas |
| `src/dominio/tipos.ts` | Tipos compartilhados (`Lancamento`, `Atalho`, `Tipo`, `Pagamento`) |
| `src/dominio/dinheiro.ts` | Converter texto em centavos e formatar centavos em BRL |
| `src/dominio/periodo.ts` | Limites de dia/semana/mês, filtro e agregação |
| `src/dominio/padroes.ts` | Atalhos que vêm semeados na primeira execução |
| `src/dados/repositorio.ts` | Interface `Repositorio` + implementação em memória |
| `src/dados/repositorioNativo.ts` | Implementação sobre Capacitor Preferences |
| `src/dados/csv.ts` | Geração do CSV de exportação |
| `src/estado/store.ts` | Estado do app e ações; único ponto que escreve no repositório |
| `src/estado/useEstado.ts` | Ponte entre o store e o React |
| `src/telas/Inicio.tsx` | Resumo do dia + grid de atalhos |
| `src/telas/Relatorios.tsx` | Abas de período, totais, quebras e lista |
| `src/telas/Ajustes.tsx` | Edição de atalhos e exportação |
| `src/componentes/BotaoAtalho.tsx` | Botão grande de atalho |
| `src/componentes/PainelConfirmacao.tsx` | Painel inferior de confirmação com formas de pagamento |
| `src/componentes/Aviso.tsx` | Aviso temporário de desfazer / erro |
| `src/estilos.css` | Tokens visuais e estilos |

---

### Task 1: Esqueleto do projeto

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`
- Create: `src/main.tsx`, `src/App.tsx`, `src/estilos.css`, `src/dominio/tipos.ts`

**Interfaces:**
- Consumes: nada
- Produces: `Tipo`, `Pagamento`, `Lancamento`, `Atalho` de `src/dominio/tipos.ts`; scripts `npm test`, `npm run build`, `npm run dev`

- [ ] **Step 1: Criar `package.json`**

```json
{
  "name": "salão-caixa",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview --host",
    "test": "vitest run"
  },
  "dependencies": {
    "@capacitor/core": "^7.0.0",
    "@capacitor/filesystem": "^7.0.0",
    "@capacitor/preferences": "^7.0.0",
    "@capacitor/share": "^7.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@capacitor/android": "^7.0.0",
    "@capacitor/cli": "^7.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.0",
    "typescript": "^5.6.0",
    "vite": "^6.0.0",
    "vitest": "^2.1.0"
  }
}
```

- [ ] **Step 2: Criar `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "noEmit": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "types": ["vitest/globals"]
  },
  "include": ["src", "vite.config.ts"]
}
```

- [ ] **Step 3: Criar `vite.config.ts`**

```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist' },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
```

- [ ] **Step 4: Criar `index.html`**

```html
<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
    <meta name="theme-color" content="#131211" />
    <title>Caixa da Salão</title>
  </head>
  <body>
    <div id="raiz"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 5: Criar `.gitignore`**

```
node_modules/
dist/
android/
.DS_Store
*.local
```

- [ ] **Step 6: Criar `src/dominio/tipos.ts`**

```ts
export type Tipo = 'ganho' | 'gasto'

export type Pagamento = 'dinheiro' | 'pix' | 'cartao'

export interface Lancamento {
  id: string
  tipo: Tipo
  /** Cópia do rótulo do atalho no momento do lançamento, não uma referência. */
  categoria: string
  /** Centavos, inteiro positivo. */
  valor: number
  pagamento: Pagamento
  /** Epoch em milissegundos. */
  ts: number
}

export interface Atalho {
  id: string
  tipo: Tipo
  rotulo: string
  /** Centavos. Zero significa "sempre perguntar o valor". */
  valorPadrao: number
  ordem: number
}
```

- [ ] **Step 7: Criar `src/main.tsx` e `src/App.tsx` mínimos**

`src/main.tsx`:

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './estilos.css'

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

`src/App.tsx`:

```tsx
export function App() {
  return <main>Caixa da Salão</main>
}
```

`src/estilos.css`:

```css
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; }
```

- [ ] **Step 8: Instalar e verificar**

Run: `npm install && npm run build && npm test`
Expected: `build` gera `dist/` sem erro. `test` termina com "No test files found" (ainda não há testes) — isso é esperado e não é falha de build.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "chore: esqueleto do projeto com Vite, React, TypeScript e Vitest"
```

---

### Task 2: Domínio — dinheiro

**Files:**
- Create: `src/dominio/dinheiro.ts`
- Test: `src/dominio/dinheiro.test.ts`

**Interfaces:**
- Consumes: nada
- Produces:
  - `paraCentavos(texto: string): number | null` — `null` quando a entrada não é um valor monetário válido
  - `formatar(centavos: number): string` — ex.: `formatar(123456) === 'R$ 1.234,56'`
  - `formatarSemSimbolo(centavos: number): string` — ex.: `'1.234,56'`

- [ ] **Step 1: Escrever o teste que falha**

`src/dominio/dinheiro.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { formatar, formatarSemSimbolo, paraCentavos } from './dinheiro'

describe('paraCentavos', () => {
  it('lê inteiros como reais', () => {
    expect(paraCentavos('35')).toBe(3500)
  })

  it('aceita vírgula e ponto como separador decimal', () => {
    expect(paraCentavos('35,50')).toBe(3550)
    expect(paraCentavos('35.50')).toBe(3550)
  })

  it('completa uma casa decimal solta', () => {
    expect(paraCentavos('35,5')).toBe(3550)
  })

  it('ignora espaços e o prefixo R$', () => {
    expect(paraCentavos(' R$ 35,00 ')).toBe(3500)
  })

  it('ignora separador de milhar', () => {
    expect(paraCentavos('1.234,56')).toBe(123456)
  })

  it('rejeita entrada vazia, texto, negativo e mais de duas casas', () => {
    expect(paraCentavos('')).toBeNull()
    expect(paraCentavos('abc')).toBeNull()
    expect(paraCentavos('-5')).toBeNull()
    expect(paraCentavos('35,555')).toBeNull()
  })

  it('aceita zero', () => {
    expect(paraCentavos('0')).toBe(0)
  })
})

describe('formatar', () => {
  it('formata no padrão brasileiro', () => {
    expect(formatar(3500)).toBe('R$ 35,00')
    expect(formatar(0)).toBe('R$ 0,00')
    expect(formatar(5)).toBe('R$ 0,05')
    expect(formatar(123456)).toBe('R$ 1.234,56')
    expect(formatar(100000000)).toBe('R$ 1.000.000,00')
  })

  it('preserva o sinal negativo', () => {
    expect(formatar(-3500)).toBe('-R$ 35,00')
  })

  it('formatarSemSimbolo omite o R$', () => {
    expect(formatarSemSimbolo(123456)).toBe('1.234,56')
  })
})
```

- [ ] **Step 2: Rodar o teste e confirmar que falha**

Run: `npx vitest run src/dominio/dinheiro.test.ts`
Expected: FAIL — não consegue resolver `./dinheiro`.

- [ ] **Step 3: Implementar**

`src/dominio/dinheiro.ts`:

```ts
/**
 * Converte texto digitado em centavos. Retorna null quando a entrada não é
 * um valor monetário válido, para que a interface possa recusar o lançamento.
 */
export function paraCentavos(texto: string): number | null {
  const limpo = texto.trim().replace(/^R\$\s*/i, '').replace(/\s/g, '')
  if (limpo === '') return null

  // Separador de milhar só aparece em grupos de três; o último separador
  // seguido de uma ou duas casas é o decimal.
  const semMilhar = limpo.replace(/[.,](?=\d{3}(?:\D|$))/g, '')
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(semMilhar)) return null

  const [inteiro, decimal = ''] = semMilhar.split(/[.,]/)
  const centavos = decimal.padEnd(2, '0')
  return Number(inteiro) * 100 + Number(centavos)
}

export function formatarSemSimbolo(centavos: number): string {
  const absoluto = Math.abs(Math.trunc(centavos))
  const reais = Math.floor(absoluto / 100)
  const resto = String(absoluto % 100).padStart(2, '0')
  const comMilhar = String(reais).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${comMilhar},${resto}`
}

export function formatar(centavos: number): string {
  const sinal = centavos < 0 ? '-' : ''
  return `${sinal}R$ ${formatarSemSimbolo(centavos)}`
}
```

- [ ] **Step 4: Rodar o teste e confirmar que passa**

Run: `npx vitest run src/dominio/dinheiro.test.ts`
Expected: PASS, todos os casos.

- [ ] **Step 5: Commit**

```bash
git add src/dominio/dinheiro.ts src/dominio/dinheiro.test.ts
git commit -m "feat: conversão e formatação de valores em centavos"
```

---

### Task 3: Domínio — períodos e agregação

**Files:**
- Create: `src/dominio/periodo.ts`
- Test: `src/dominio/periodo.test.ts`

**Interfaces:**
- Consumes: `Lancamento`, `Pagamento`, `Tipo` de `src/dominio/tipos.ts`
- Produces:
  - `type Granularidade = 'dia' | 'semana' | 'mes'`
  - `interface Intervalo { inicio: number; fim: number }` — `fim` é **exclusivo**
  - `intervaloDe(granularidade: Granularidade, referencia: Date): Intervalo`
  - `deslocar(granularidade: Granularidade, referencia: Date, passos: number): Date`
  - `rotularPeriodo(granularidade: Granularidade, referencia: Date, hoje: Date): string`
  - `filtrar(lancamentos: Lancamento[], intervalo: Intervalo): Lancamento[]`
  - `resumir(lancamentos: Lancamento[]): Resumo` com
    `interface Resumo { entradas: number; saidas: number; lucro: number; porCategoria: LinhaCategoria[]; porPagamento: LinhaPagamento[] }`,
    `interface LinhaCategoria { categoria: string; tipo: Tipo; total: number }`,
    `interface LinhaPagamento { pagamento: Pagamento; entradas: number; saidas: number }`

- [ ] **Step 1: Escrever o teste que falha**

`src/dominio/periodo.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import type { Lancamento } from './tipos'
import { deslocar, filtrar, intervaloDe, resumir, rotularPeriodo } from './periodo'

// 12/08/2026 é uma quarta-feira.
const QUARTA = new Date(2026, 7, 12, 14, 30)

function lancamento(parcial: Partial<Lancamento>): Lancamento {
  return {
    id: 'x',
    tipo: 'ganho',
    categoria: 'Corte',
    valor: 3500,
    pagamento: 'dinheiro',
    ts: QUARTA.getTime(),
    ...parcial,
  }
}

describe('intervaloDe', () => {
  it('dia vai da meia-noite à meia-noite seguinte', () => {
    const { inicio, fim } = intervaloDe('dia', QUARTA)
    expect(new Date(inicio)).toEqual(new Date(2026, 7, 12, 0, 0, 0, 0))
    expect(new Date(fim)).toEqual(new Date(2026, 7, 13, 0, 0, 0, 0))
  })

  it('semana começa na segunda e termina na segunda seguinte', () => {
    const { inicio, fim } = intervaloDe('semana', QUARTA)
    expect(new Date(inicio)).toEqual(new Date(2026, 7, 10, 0, 0, 0, 0))
    expect(new Date(fim)).toEqual(new Date(2026, 7, 17, 0, 0, 0, 0))
  })

  it('domingo pertence à semana que começou na segunda anterior', () => {
    const domingo = new Date(2026, 7, 16, 23, 0)
    const { inicio } = intervaloDe('semana', domingo)
    expect(new Date(inicio)).toEqual(new Date(2026, 7, 10, 0, 0, 0, 0))
  })

  it('semana pode atravessar a virada de mês', () => {
    const quartaDeJulho = new Date(2026, 6, 29)
    const { inicio, fim } = intervaloDe('semana', quartaDeJulho)
    expect(new Date(inicio)).toEqual(new Date(2026, 6, 27, 0, 0, 0, 0))
    expect(new Date(fim)).toEqual(new Date(2026, 7, 3, 0, 0, 0, 0))
  })

  it('mês vai do dia 1 ao dia 1 do mês seguinte', () => {
    const { inicio, fim } = intervaloDe('mes', QUARTA)
    expect(new Date(inicio)).toEqual(new Date(2026, 7, 1, 0, 0, 0, 0))
    expect(new Date(fim)).toEqual(new Date(2026, 8, 1, 0, 0, 0, 0))
  })

  it('mês de dezembro vira para janeiro do ano seguinte', () => {
    const { fim } = intervaloDe('mes', new Date(2026, 11, 20))
    expect(new Date(fim)).toEqual(new Date(2027, 0, 1, 0, 0, 0, 0))
  })
})

describe('deslocar', () => {
  it('anda dias', () => {
    expect(deslocar('dia', QUARTA, -1).getDate()).toBe(11)
  })

  it('anda semanas de sete em sete dias', () => {
    const anterior = deslocar('semana', QUARTA, -1)
    expect(intervaloDe('semana', anterior).inicio).toBe(
      new Date(2026, 7, 3, 0, 0, 0, 0).getTime(),
    )
  })

  it('anda meses sem estourar o dia', () => {
    // 31 de março menos um mês não pode virar 3 de março.
    const trintaEUm = new Date(2026, 2, 31)
    const anterior = deslocar('mes', trintaEUm, -1)
    expect(intervaloDe('mes', anterior).inicio).toBe(
      new Date(2026, 1, 1, 0, 0, 0, 0).getTime(),
    )
  })
})

describe('rotularPeriodo', () => {
  it('nomeia o dia de hoje e o de ontem', () => {
    expect(rotularPeriodo('dia', QUARTA, QUARTA)).toBe('Hoje')
    expect(rotularPeriodo('dia', new Date(2026, 7, 11), QUARTA)).toBe('Ontem')
  })

  it('mostra a data para outros dias', () => {
    expect(rotularPeriodo('dia', new Date(2026, 7, 3), QUARTA)).toBe('03/08')
  })

  it('mostra o intervalo da semana', () => {
    expect(rotularPeriodo('semana', QUARTA, QUARTA)).toBe('10/08 a 16/08')
  })

  it('mostra o mês por extenso', () => {
    expect(rotularPeriodo('mes', QUARTA, QUARTA)).toBe('Agosto 2026')
  })
})

describe('filtrar', () => {
  it('inclui o início e exclui o fim do intervalo', () => {
    const intervalo = intervaloDe('dia', QUARTA)
    const dentro = lancamento({ id: 'dentro', ts: intervalo.inicio })
    const fora = lancamento({ id: 'fora', ts: intervalo.fim })
    expect(filtrar([dentro, fora], intervalo).map((l) => l.id)).toEqual(['dentro'])
  })
})

describe('resumir', () => {
  const lancamentos = [
    lancamento({ tipo: 'ganho', categoria: 'Corte', valor: 3500, pagamento: 'dinheiro' }),
    lancamento({ tipo: 'ganho', categoria: 'Corte', valor: 3500, pagamento: 'pix' }),
    lancamento({ tipo: 'ganho', categoria: 'Barba', valor: 2500, pagamento: 'cartao' }),
    lancamento({ tipo: 'gasto', categoria: 'Produtos', valor: 4000, pagamento: 'dinheiro' }),
  ]

  it('soma entradas, saídas e lucro', () => {
    const r = resumir(lancamentos)
    expect(r.entradas).toBe(9500)
    expect(r.saidas).toBe(4000)
    expect(r.lucro).toBe(5500)
  })

  it('agrupa por categoria, do maior para o menor', () => {
    expect(resumir(lancamentos).porCategoria).toEqual([
      { categoria: 'Corte', tipo: 'ganho', total: 7000 },
      { categoria: 'Barba', tipo: 'ganho', total: 2500 },
      { categoria: 'Produtos', tipo: 'gasto', total: 4000 },
    ])
  })

  it('agrupa por forma de pagamento separando entradas de saídas', () => {
    expect(resumir(lancamentos).porPagamento).toEqual([
      { pagamento: 'dinheiro', entradas: 3500, saidas: 4000 },
      { pagamento: 'pix', entradas: 3500, saidas: 0 },
      { pagamento: 'cartao', entradas: 2500, saidas: 0 },
    ])
  })

  it('devolve tudo zerado sem lançamentos', () => {
    const r = resumir([])
    expect(r).toEqual({
      entradas: 0,
      saidas: 0,
      lucro: 0,
      porCategoria: [],
      porPagamento: [],
    })
  })
})
```

Observação sobre `porCategoria`: a ordenação é por tipo primeiro (ganhos antes de gastos) e, dentro de cada tipo, do maior total para o menor. É isso que o teste acima descreve.

- [ ] **Step 2: Rodar o teste e confirmar que falha**

Run: `npx vitest run src/dominio/periodo.test.ts`
Expected: FAIL — não consegue resolver `./periodo`.

- [ ] **Step 3: Implementar**

`src/dominio/periodo.ts`:

```ts
import type { Lancamento, Pagamento, Tipo } from './tipos'

export type Granularidade = 'dia' | 'semana' | 'mes'

/** `fim` é exclusivo: um lançamento exatamente em `fim` pertence ao próximo período. */
export interface Intervalo {
  inicio: number
  fim: number
}

export interface LinhaCategoria {
  categoria: string
  tipo: Tipo
  total: number
}

export interface LinhaPagamento {
  pagamento: Pagamento
  entradas: number
  saidas: number
}

export interface Resumo {
  entradas: number
  saidas: number
  lucro: number
  porCategoria: LinhaCategoria[]
  porPagamento: LinhaPagamento[]
}

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

const ORDEM_PAGAMENTO: Pagamento[] = ['dinheiro', 'pix', 'cartao']

function meiaNoite(data: Date): Date {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate())
}

/** Segunda-feira da semana que contém `data`. */
function segundaFeira(data: Date): Date {
  const dia = meiaNoite(data)
  // getDay(): 0 = domingo. Domingo recua 6 dias, segunda recua 0.
  const recuo = (dia.getDay() + 6) % 7
  dia.setDate(dia.getDate() - recuo)
  return dia
}

export function intervaloDe(granularidade: Granularidade, referencia: Date): Intervalo {
  if (granularidade === 'dia') {
    const inicio = meiaNoite(referencia)
    const fim = new Date(inicio)
    fim.setDate(fim.getDate() + 1)
    return { inicio: inicio.getTime(), fim: fim.getTime() }
  }

  if (granularidade === 'semana') {
    const inicio = segundaFeira(referencia)
    const fim = new Date(inicio)
    fim.setDate(fim.getDate() + 7)
    return { inicio: inicio.getTime(), fim: fim.getTime() }
  }

  const inicio = new Date(referencia.getFullYear(), referencia.getMonth(), 1)
  const fim = new Date(referencia.getFullYear(), referencia.getMonth() + 1, 1)
  return { inicio: inicio.getTime(), fim: fim.getTime() }
}

export function deslocar(granularidade: Granularidade, referencia: Date, passos: number): Date {
  if (granularidade === 'mes') {
    // Ancorar no dia 1 evita que 31/03 - 1 mês vire 03/03.
    return new Date(referencia.getFullYear(), referencia.getMonth() + passos, 1)
  }
  const dias = granularidade === 'semana' ? 7 * passos : passos
  const nova = meiaNoite(referencia)
  nova.setDate(nova.getDate() + dias)
  return nova
}

function ddmm(data: Date): string {
  const dia = String(data.getDate()).padStart(2, '0')
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  return `${dia}/${mes}`
}

export function rotularPeriodo(
  granularidade: Granularidade,
  referencia: Date,
  hoje: Date,
): string {
  if (granularidade === 'dia') {
    const alvo = meiaNoite(referencia).getTime()
    if (alvo === meiaNoite(hoje).getTime()) return 'Hoje'
    if (alvo === intervaloDe('dia', deslocar('dia', hoje, -1)).inicio) return 'Ontem'
    return ddmm(referencia)
  }

  if (granularidade === 'semana') {
    const { inicio, fim } = intervaloDe('semana', referencia)
    const domingo = new Date(fim)
    domingo.setDate(domingo.getDate() - 1)
    return `${ddmm(new Date(inicio))} a ${ddmm(domingo)}`
  }

  return `${MESES[referencia.getMonth()]} ${referencia.getFullYear()}`
}

export function filtrar(lancamentos: Lancamento[], intervalo: Intervalo): Lancamento[] {
  return lancamentos.filter((l) => l.ts >= intervalo.inicio && l.ts < intervalo.fim)
}

export function resumir(lancamentos: Lancamento[]): Resumo {
  let entradas = 0
  let saidas = 0
  const categorias = new Map<string, LinhaCategoria>()
  const pagamentos = new Map<Pagamento, LinhaPagamento>()

  for (const l of lancamentos) {
    if (l.tipo === 'ganho') entradas += l.valor
    else saidas += l.valor

    const chave = `${l.tipo}|${l.categoria}`
    const linha = categorias.get(chave)
    if (linha) linha.total += l.valor
    else categorias.set(chave, { categoria: l.categoria, tipo: l.tipo, total: l.valor })

    const pag = pagamentos.get(l.pagamento) ?? {
      pagamento: l.pagamento,
      entradas: 0,
      saidas: 0,
    }
    if (l.tipo === 'ganho') pag.entradas += l.valor
    else pag.saidas += l.valor
    pagamentos.set(l.pagamento, pag)
  }

  const porCategoria = [...categorias.values()].sort((a, b) => {
    if (a.tipo !== b.tipo) return a.tipo === 'ganho' ? -1 : 1
    return b.total - a.total
  })

  const porPagamento = ORDEM_PAGAMENTO.map((p) => pagamentos.get(p)).filter(
    (p): p is LinhaPagamento => p !== undefined,
  )

  return { entradas, saidas, lucro: entradas - saidas, porCategoria, porPagamento }
}
```

- [ ] **Step 4: Rodar o teste e confirmar que passa**

Run: `npx vitest run src/dominio/periodo.test.ts`
Expected: PASS, todos os casos.

- [ ] **Step 5: Commit**

```bash
git add src/dominio/periodo.ts src/dominio/periodo.test.ts
git commit -m "feat: cálculo de períodos e agregação de lançamentos"
```

---

### Task 4: Persistência

**Files:**
- Create: `src/dominio/padroes.ts`
- Create: `src/dados/repositorio.ts`
- Create: `src/dados/repositorioNativo.ts`

**Interfaces:**
- Consumes: `Atalho`, `Lancamento` de `src/dominio/tipos.ts`
- Produces:
  - `ATALHOS_PADRAO: Atalho[]` de `src/dominio/padroes.ts`
  - `interface DadosPersistidos { lancamentos: Lancamento[]; atalhos: Atalho[] }`
  - `interface ResultadoCarga extends DadosPersistidos { corrompido: boolean }`
  - `interface Repositorio { carregar(): Promise<ResultadoCarga>; salvar(dados: DadosPersistidos): Promise<void> }`
  - `criarRepositorioMemoria(inicial?: Partial<DadosPersistidos>, opcoes?: { falharAoSalvar?: boolean; corrompido?: boolean }): Repositorio`
  - `repositorioNativo: Repositorio` de `src/dados/repositorioNativo.ts`

Esta tarefa não tem teste próprio: o repositório em memória existe para servir os testes da Task 5, e a implementação nativa depende do Capacitor, que não roda em Vitest. A verificação aqui é a checagem de tipos.

- [ ] **Step 1: Criar `src/dominio/padroes.ts`**

```ts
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
```

- [ ] **Step 2: Criar `src/dados/repositorio.ts`**

```ts
import type { Atalho, Lancamento } from '../dominio/tipos'

export interface DadosPersistidos {
  lancamentos: Lancamento[]
  atalhos: Atalho[]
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
  }

  return {
    async carregar() {
      return { ...dados, corrompido: opcoes.corrompido ?? false }
    },
    async salvar(novos) {
      if (opcoes.falharAoSalvar) throw new Error('falha simulada de gravação')
      dados = { lancamentos: [...novos.lancamentos], atalhos: [...novos.atalhos] }
    },
  }
}
```

- [ ] **Step 3: Criar `src/dados/repositorioNativo.ts`**

```ts
import { Preferences } from '@capacitor/preferences'
import type { DadosPersistidos, Repositorio, ResultadoCarga } from './repositorio'

const CHAVE_LANCAMENTOS = 'lancamentos'
const CHAVE_ATALHOS = 'atalhos'

/**
 * Grava no armazenamento nativo do Android (SharedPreferences). No navegador,
 * o plugin cai para localStorage, o que serve ao desenvolvimento.
 */
export const repositorioNativo: Repositorio = {
  async carregar(): Promise<ResultadoCarga> {
    const [brutoLancamentos, brutoAtalhos] = await Promise.all([
      Preferences.get({ key: CHAVE_LANCAMENTOS }),
      Preferences.get({ key: CHAVE_ATALHOS }),
    ])

    let corrompido = false

    function lerLista<T>(bruto: string | null): T[] {
      if (bruto === null || bruto === '') return []
      try {
        const valor: unknown = JSON.parse(bruto)
        if (!Array.isArray(valor)) {
          corrompido = true
          return []
        }
        return valor as T[]
      } catch {
        corrompido = true
        return []
      }
    }

    return {
      lancamentos: lerLista(brutoLancamentos.value),
      atalhos: lerLista(brutoAtalhos.value),
      corrompido,
    }
  },

  async salvar(dados: DadosPersistidos): Promise<void> {
    await Preferences.set({
      key: CHAVE_LANCAMENTOS,
      value: JSON.stringify(dados.lancamentos),
    })
    await Preferences.set({
      key: CHAVE_ATALHOS,
      value: JSON.stringify(dados.atalhos),
    })
  },
}
```

- [ ] **Step 4: Verificar tipos**

Run: `npx tsc --noEmit`
Expected: sem erros.

- [ ] **Step 5: Commit**

```bash
git add src/dominio/padroes.ts src/dados/
git commit -m "feat: camada de persistência com implementação nativa e em memória"
```

---

### Task 5: Estado do app

**Files:**
- Create: `src/estado/store.ts`
- Create: `src/estado/useEstado.ts`
- Test: `src/estado/store.test.ts`

**Interfaces:**
- Consumes: `Repositorio`, `criarRepositorioMemoria` de `src/dados/repositorio.ts`; `ATALHOS_PADRAO` de `src/dominio/padroes.ts`; tipos de `src/dominio/tipos.ts`
- Produces:
  - `interface Estado { pronto: boolean; lancamentos: Lancamento[]; atalhos: Atalho[]; erro: string | null }`
  - `interface NovoLancamento { tipo: Tipo; categoria: string; valor: number; pagamento: Pagamento }`
  - `interface Store { obter(): Estado; inscrever(ouvinte: () => void): () => void; iniciar(): Promise<void>; adicionar(novo: NovoLancamento): Promise<{ ok: boolean; lancamento: Lancamento }>; excluir(id: string): Promise<boolean>; salvarAtalhos(atalhos: Atalho[]): Promise<boolean>; limparErro(): void }`
  - `criarStore(repositorio: Repositorio, opcoes?: { agora?: () => number; gerarId?: () => string }): Store`
  - `useEstado(store: Store): Estado` de `src/estado/useEstado.ts`

- [ ] **Step 1: Escrever o teste que falha**

`src/estado/store.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { criarRepositorioMemoria } from '../dados/repositorio'
import { ATALHOS_PADRAO } from '../dominio/padroes'
import type { Lancamento } from '../dominio/tipos'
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
```

- [ ] **Step 2: Rodar o teste e confirmar que falha**

Run: `npx vitest run src/estado/store.test.ts`
Expected: FAIL — não consegue resolver `./store`.

- [ ] **Step 3: Implementar o store**

`src/estado/store.ts`:

```ts
import type { DadosPersistidos, Repositorio } from '../dados/repositorio'
import { ATALHOS_PADRAO } from '../dominio/padroes'
import type { Atalho, Lancamento, Pagamento, Tipo } from '../dominio/tipos'

export interface Estado {
  pronto: boolean
  lancamentos: Lancamento[]
  atalhos: Atalho[]
  erro: string | null
}

export interface NovoLancamento {
  tipo: Tipo
  categoria: string
  valor: number
  pagamento: Pagamento
}

export interface Store {
  obter(): Estado
  inscrever(ouvinte: () => void): () => void
  iniciar(): Promise<void>
  adicionar(novo: NovoLancamento): Promise<{ ok: boolean; lancamento: Lancamento }>
  excluir(id: string): Promise<boolean>
  salvarAtalhos(atalhos: Atalho[]): Promise<boolean>
  limparErro(): void
}

const ERRO_GRAVACAO =
  'Não foi possível salvar no aparelho. O lançamento está na tela, mas pode se perder ao fechar o app.'
const ERRO_LEITURA = 'Os dados gravados estavam ilegíveis e o app recomeçou do zero.'

export function criarStore(
  repositorio: Repositorio,
  opcoes: { agora?: () => number; gerarId?: () => string } = {},
): Store {
  const agora = opcoes.agora ?? (() => Date.now())
  const gerarId = opcoes.gerarId ?? (() => crypto.randomUUID())

  let estado: Estado = { pronto: false, lancamentos: [], atalhos: [], erro: null }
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
    definir({ ...dados, erro: null })
    try {
      await repositorio.salvar(dados)
      return true
    } catch {
      definir({ erro: ERRO_GRAVACAO })
      return false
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
        erro: carga.corrompido ? ERRO_LEITURA : null,
      })

      if (precisaSemear) {
        try {
          await repositorio.salvar({ lancamentos: carga.lancamentos, atalhos })
        } catch {
          definir({ erro: ERRO_GRAVACAO })
        }
      }
    },

    async adicionar(novo) {
      const lancamento: Lancamento = { ...novo, id: gerarId(), ts: agora() }
      const ok = await aplicar({
        lancamentos: [...estado.lancamentos, lancamento],
        atalhos: estado.atalhos,
      })
      return { ok, lancamento }
    },

    async excluir(id) {
      return aplicar({
        lancamentos: estado.lancamentos.filter((l) => l.id !== id),
        atalhos: estado.atalhos,
      })
    },

    async salvarAtalhos(atalhos) {
      return aplicar({ lancamentos: estado.lancamentos, atalhos })
    },

    limparErro() {
      definir({ erro: null })
    },
  }
}
```

- [ ] **Step 4: Rodar o teste e confirmar que passa**

Run: `npx vitest run src/estado/store.test.ts`
Expected: PASS, todos os casos.

- [ ] **Step 5: Criar a ponte com o React**

`src/estado/useEstado.ts`:

```ts
import { useSyncExternalStore } from 'react'
import type { Estado, Store } from './store'

export function useEstado(store: Store): Estado {
  return useSyncExternalStore(store.inscrever, store.obter, store.obter)
}
```

- [ ] **Step 6: Verificar tipos e a suíte inteira**

Run: `npx tsc --noEmit && npm test`
Expected: sem erros de tipo; todos os testes passam.

- [ ] **Step 7: Commit**

```bash
git add src/estado/
git commit -m "feat: store de lançamentos e atalhos com persistência"
```

---

### Task 6: Exportação em CSV

**Files:**
- Create: `src/dados/csv.ts`
- Test: `src/dados/csv.test.ts`

**Interfaces:**
- Consumes: `Lancamento` de `src/dominio/tipos.ts`
- Produces: `gerarCsv(lancamentos: Lancamento[]): string`

Formato: separador **ponto e vírgula** e decimal com **vírgula**, que é o que o Excel em português abre sem pedir configuração.

- [ ] **Step 1: Escrever o teste que falha**

`src/dados/csv.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import type { Lancamento } from '../dominio/tipos'
import { gerarCsv } from './csv'

const base: Lancamento = {
  id: '1',
  tipo: 'ganho',
  categoria: 'Corte',
  valor: 3500,
  pagamento: 'dinheiro',
  ts: new Date(2026, 7, 12, 14, 5).getTime(),
}

describe('gerarCsv', () => {
  it('escreve o cabeçalho mesmo sem lançamentos', () => {
    expect(gerarCsv([])).toBe('data;hora;tipo;categoria;valor;pagamento')
  })

  it('escreve uma linha por lançamento no formato brasileiro', () => {
    expect(gerarCsv([base]).split('\r\n')[1]).toBe(
      '12/08/2026;14:05;ganho;Corte;35,00;dinheiro',
    )
  })

  it('ordena do mais antigo para o mais recente', () => {
    const antigo = { ...base, id: '2', categoria: 'Barba', ts: base.ts - 60_000 }
    const linhas = gerarCsv([base, antigo]).split('\r\n')
    expect(linhas[1]).toContain('Barba')
    expect(linhas[2]).toContain('Corte')
  })

  it('protege categorias que contêm o separador ou aspas', () => {
    const estranho = { ...base, categoria: 'Corte; "top"' }
    expect(gerarCsv([estranho]).split('\r\n')[1]).toContain('"Corte; ""top"""')
  })
})
```

- [ ] **Step 2: Rodar o teste e confirmar que falha**

Run: `npx vitest run src/dados/csv.test.ts`
Expected: FAIL — não consegue resolver `./csv`.

- [ ] **Step 3: Implementar**

`src/dados/csv.ts`:

```ts
import type { Lancamento } from '../dominio/tipos'

const CABECALHO = 'data;hora;tipo;categoria;valor;pagamento'

function doisDigitos(n: number): string {
  return String(n).padStart(2, '0')
}

function proteger(texto: string): string {
  if (!/[;"\r\n]/.test(texto)) return texto
  return `"${texto.replace(/"/g, '""')}"`
}

export function gerarCsv(lancamentos: Lancamento[]): string {
  const linhas = [...lancamentos]
    .sort((a, b) => a.ts - b.ts)
    .map((l) => {
      const d = new Date(l.ts)
      const data = `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}/${d.getFullYear()}`
      const hora = `${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`
      const valor = `${Math.floor(l.valor / 100)},${doisDigitos(l.valor % 100)}`
      return [data, hora, l.tipo, proteger(l.categoria), valor, l.pagamento].join(';')
    })

  return [CABECALHO, ...linhas].join('\r\n')
}
```

- [ ] **Step 4: Rodar o teste e confirmar que passa**

Run: `npx vitest run src/dados/csv.test.ts`
Expected: PASS, todos os casos.

- [ ] **Step 5: Commit**

```bash
git add src/dados/csv.ts src/dados/csv.test.ts
git commit -m "feat: exportação dos lançamentos em CSV"
```

---

### Task 6B: Descrição opcional em todo lançamento

Alteração pedida depois da aprovação dos mocks. Mexe em três arquivos já commitados.

**Files:**
- Modify: `src/dominio/tipos.ts`
- Modify: `src/dados/csv.ts`
- Modify: `src/dados/csv.test.ts`
- Modify: `src/estado/store.ts`
- Modify: `src/estado/store.test.ts`

**Interfaces:**
- Consumes: nada novo
- Produces:
  - `Lancamento` ganha `descricao?: string` — ausente quando não anotado
  - `NovoLancamento` ganha `descricao?: string`
  - `gerarCsv` passa a emitir a coluna `descricao` no fim do cabeçalho e de cada linha

Regras: a descrição é aparada (`trim`), truncada em **60 caracteres**, e quando fica vazia
o campo **não é gravado** — nada de `descricao: ''` no armazenamento. Ela nunca substitui
`categoria`, nem no atalho "Outro".

- [ ] **Step 1: Acrescentar o campo em `src/dominio/tipos.ts`**

Dentro de `interface Lancamento`, depois de `ts`:

```ts
  /** Anotação livre do lançamento. Ausente quando não preenchida. */
  descricao?: string
```

- [ ] **Step 2: Escrever os testes que falham**

Em `src/dados/csv.test.ts`, trocar o teste do cabeçalho e o da linha, e acrescentar um:

```ts
  it('escreve o cabeçalho mesmo sem lançamentos', () => {
    expect(gerarCsv([])).toBe('data;hora;tipo;categoria;valor;pagamento;descricao')
  })

  it('escreve uma linha por lançamento no formato brasileiro', () => {
    expect(gerarCsv([base]).split('\r\n')[1]).toBe(
      '12/08/2026;14:05;ganho;Corte;35,00;dinheiro;',
    )
  })

  it('escreve a descrição quando existe e protege o separador', () => {
    const anotado = { ...base, descricao: 'filho do seu João; o de sempre' }
    expect(gerarCsv([anotado]).split('\r\n')[1]).toBe(
      '12/08/2026;14:05;ganho;Corte;35,00;dinheiro;"filho do seu João; o de sempre"',
    )
  })
```

Em `src/estado/store.test.ts`, dentro de `describe('adicionar')`:

```ts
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
```

- [ ] **Step 3: Rodar os testes e confirmar que falham**

Run: `npx vitest run src/dados/csv.test.ts src/estado/store.test.ts`
Expected: FAIL — o CSV sai sem a coluna `descricao` e `adicionar` ignora o campo.

- [ ] **Step 4: Implementar no CSV**

Em `src/dados/csv.ts`, trocar a constante e a montagem da linha:

```ts
const CABECALHO = 'data;hora;tipo;categoria;valor;pagamento;descricao'
```

```ts
      return [
        data,
        hora,
        l.tipo,
        proteger(l.categoria),
        valor,
        l.pagamento,
        proteger(l.descricao ?? ''),
      ].join(';')
```

- [ ] **Step 5: Implementar no store**

Em `src/estado/store.ts`, acrescentar o campo à interface:

```ts
export interface NovoLancamento {
  tipo: Tipo
  categoria: string
  valor: number
  pagamento: Pagamento
  descricao?: string
}
```

Acrescentar a constante junto das outras mensagens:

```ts
const LIMITE_DESCRICAO = 60
```

E trocar o corpo de `adicionar`:

```ts
    async adicionar(novo) {
      const { descricao, ...resto } = novo
      const anotacao = descricao?.trim().slice(0, LIMITE_DESCRICAO)

      const lancamento: Lancamento = {
        ...resto,
        id: gerarId(),
        ts: agora(),
        // Chave ausente em vez de string vazia: o que não foi anotado não é gravado.
        ...(anotacao ? { descricao: anotacao } : {}),
      }

      const ok = await aplicar({
        lancamentos: [...estado.lancamentos, lancamento],
        atalhos: estado.atalhos,
      })
      return { ok, lancamento }
    },
```

- [ ] **Step 6: Rodar os testes e confirmar que passam**

Run: `npx tsc --noEmit && npm test`
Expected: sem erros de tipo; todos os testes passam, incluindo os cinco novos.

- [ ] **Step 7: Commit**

```bash
git add src/dominio/tipos.ts src/dados/csv.ts src/dados/csv.test.ts src/estado/store.ts src/estado/store.test.ts
git commit -m "feat: descrição opcional em qualquer lançamento"
```

---

### Task 7: Tela de Início e painel de confirmação

**SKILL OBRIGATÓRIA:** antes de escrever qualquer código desta tarefa, invoque a skill `frontend-design:frontend-design`. É exigência das instruções globais do usuário para qualquer trabalho visual. O CSS abaixo é um ponto de partida funcional (contraste, alvos de toque de 56 px, área segura); a skill decide o acabamento visual.

**Files:**
- Create: `src/componentes/BotaoAtalho.tsx`, `src/componentes/PainelConfirmacao.tsx`, `src/componentes/Aviso.tsx`
- Create: `src/telas/Inicio.tsx`
- Modify: `src/App.tsx`, `src/main.tsx`, `src/estilos.css`

**Interfaces:**
- Consumes: `useEstado`, `criarStore`, `repositorioNativo`, `formatar`, `paraCentavos`, `intervaloDe`, `filtrar`, `resumir`
- Produces:
  - `BotaoAtalho({ atalho, onSelecionar }: { atalho: Atalho; onSelecionar: (a: Atalho) => void })`
  - `PainelConfirmacao({ atalho, onConfirmar, onCancelar }: { atalho: Atalho; onConfirmar: (dados: { categoria: string; valor: number; pagamento: Pagamento; descricao?: string }) => void; onCancelar: () => void })`
  - `Aviso({ mensagem, acao, onAcao, onFechar, tom }: { mensagem: string; acao?: string; onAcao?: () => void; onFechar: () => void; tom: 'sucesso' | 'erro' })`
  - `Inicio({ store, onAbrirRelatorios, onAbrirAjustes }: { store: Store; onAbrirRelatorios: () => void; onAbrirAjustes: () => void })`

Regras de comportamento desta tela:

- O grid mostra os atalhos do tipo selecionado (`ganho` por padrão), ordenados por `ordem`.
- Tocar num atalho abre o painel. Atalho com `valorPadrao === 0` abre com o campo de valor vazio e focado.
- **Todo** atalho mostra o campo de descrição, opcional, limitado a 60 caracteres. Não há
  mais tratamento especial para o atalho "Outro": `categoria` é sempre o rótulo do atalho.
- As três formas de pagamento ficam **desabilitadas enquanto não houver valor válido maior
  que zero**, e a dica sob o campo diz `Digite o valor`. Com valor válido elas acendem e a
  dica vira `Toque no valor para mudar`.
- Tocar numa forma de pagamento **confirma e fecha** — são os dois toques do caminho feliz.
- Após salvar com sucesso, aparece por 5 segundos: `Lançado R$ 35,00 · Desfazer`.
- Se `estado.erro` estiver preenchido, o aviso de erro toma o lugar do aviso de sucesso.

- [ ] **Step 1: Invocar a skill de design**

Invoque `frontend-design:frontend-design` e siga o que ela orientar para o acabamento visual das telas.

- [ ] **Step 2: Escrever o sistema visual em `src/estilos.css`**

O CSS completo foi escrito na passagem de design (skill `frontend-design`) e já está em
`src/estilos.css`, aprovado pelo usuário nos mocks. Direção "navalha e latão": fundo
carvão `#131211`, superfície `#1C1A18`, tinta creme `#F2EAD9`, latão `#D9A441` para
ganho, vermelho de poste `#C8402F` para gasto; tipografia Archivo variável servida de
`public/fontes/archivo.woff2`, com `font-stretch: 80%` e peso 800 nos números.

Esta alteração acrescenta dois estados ao arquivo:

```css
.pagamentos button:disabled {
  background: var(--esmalte-alto);
  color: var(--creme-fraco);
  cursor: default;
}

.painel-campo.descricao {
  font-size: 16px;
}
```

- [ ] **Step 3: Criar `src/componentes/BotaoAtalho.tsx`**

```tsx
import { formatar } from '../dominio/dinheiro'
import type { Atalho } from '../dominio/tipos'

export function BotaoAtalho({
  atalho,
  onSelecionar,
}: {
  atalho: Atalho
  onSelecionar: (atalho: Atalho) => void
}) {
  return (
    <button className={`atalho ${atalho.tipo}`} onClick={() => onSelecionar(atalho)}>
      <span className="atalho-rotulo">{atalho.rotulo}</span>
      <span className="atalho-valor">
        {atalho.valorPadrao > 0 ? formatar(atalho.valorPadrao) : 'valor livre'}
      </span>
    </button>
  )
}
```

- [ ] **Step 4: Criar `src/componentes/PainelConfirmacao.tsx`**

```tsx
import { useEffect, useMemo, useRef, useState } from 'react'
import { formatarSemSimbolo, paraCentavos } from '../dominio/dinheiro'
import type { Atalho, Pagamento } from '../dominio/tipos'

const FORMAS: { valor: Pagamento; rotulo: string }[] = [
  { valor: 'dinheiro', rotulo: 'Dinheiro' },
  { valor: 'pix', rotulo: 'Pix' },
  { valor: 'cartao', rotulo: 'Cartão' },
]

const LIMITE_DESCRICAO = 60

export function PainelConfirmacao({
  atalho,
  onConfirmar,
  onCancelar,
}: {
  atalho: Atalho
  onConfirmar: (dados: {
    categoria: string
    valor: number
    pagamento: Pagamento
    descricao?: string
  }) => void
  onCancelar: () => void
}) {
  const valorLivre = atalho.valorPadrao === 0
  const [texto, setTexto] = useState(
    valorLivre ? '' : formatarSemSimbolo(atalho.valorPadrao),
  )
  const [descricao, setDescricao] = useState('')
  const campoValor = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (valorLivre) campoValor.current?.focus()
  }, [valorLivre])

  // Sem valor válido não há o que confirmar: as formas de pagamento ficam apagadas.
  const valor = useMemo(() => paraCentavos(texto), [texto])
  const pronto = valor !== null && valor > 0

  function confirmar(pagamento: Pagamento) {
    if (!pronto) return
    const anotacao = descricao.trim()
    onConfirmar({
      categoria: atalho.rotulo,
      valor,
      pagamento,
      ...(anotacao ? { descricao: anotacao } : {}),
    })
  }

  return (
    <div className="fundo-painel" onClick={onCancelar}>
      <div
        className={`painel ${atalho.tipo}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={`${atalho.tipo === 'ganho' ? 'Ganho' : 'Gasto'}: ${atalho.rotulo}`}
      >
        <div className="eyebrow">
          {atalho.tipo === 'ganho' ? 'Ganho' : 'Gasto'} · {atalho.rotulo}
        </div>

        <input
          ref={campoValor}
          className="painel-campo painel-valor"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          inputMode="decimal"
          placeholder="0,00"
          aria-label="Valor"
        />

        <div className="painel-dica">
          {pronto ? 'Toque no valor para mudar' : 'Digite o valor'}
        </div>

        <input
          className="painel-campo descricao"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value.slice(0, LIMITE_DESCRICAO))}
          placeholder="Descrição (opcional)"
          aria-label="Descrição"
        />

        <div className="pagamentos">
          {FORMAS.map((f) => (
            <button key={f.valor} disabled={!pronto} onClick={() => confirmar(f.valor)}>
              {f.rotulo}
            </button>
          ))}
        </div>

        <button className="cancelar" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </div>
  )
}
```


- [ ] **Step 5: Criar `src/componentes/Aviso.tsx`**

```tsx
import { useEffect } from 'react'

export function Aviso({
  mensagem,
  acao,
  onAcao,
  onFechar,
  tom,
}: {
  mensagem: string
  acao?: string
  onAcao?: () => void
  onFechar: () => void
  tom: 'sucesso' | 'erro'
}) {
  useEffect(() => {
    const t = setTimeout(onFechar, tom === 'erro' ? 8000 : 5000)
    return () => clearTimeout(t)
  }, [mensagem, onFechar, tom])

  return (
    <div className={`aviso ${tom === 'erro' ? 'erro' : ''}`} role="status">
      <span>{mensagem}</span>
      {acao && onAcao && <button onClick={onAcao}>{acao}</button>}
    </div>
  )
}
```

- [ ] **Step 6: Criar `src/telas/Inicio.tsx`**

```tsx
import { useMemo, useState } from 'react'
import { Aviso } from '../componentes/Aviso'
import { BotaoAtalho } from '../componentes/BotaoAtalho'
import { PainelConfirmacao } from '../componentes/PainelConfirmacao'
import { formatar } from '../dominio/dinheiro'
import { filtrar, intervaloDe, resumir } from '../dominio/periodo'
import type { Atalho, Tipo } from '../dominio/tipos'
import type { Store } from '../estado/store'
import { useEstado } from '../estado/useEstado'

export function Inicio({
  store,
  onAbrirRelatorios,
  onAbrirAjustes,
}: {
  store: Store
  onAbrirRelatorios: () => void
  onAbrirAjustes: () => void
}) {
  const estado = useEstado(store)
  const [tipo, setTipo] = useState<Tipo>('ganho')
  const [selecionado, setSelecionado] = useState<Atalho | null>(null)
  const [ultimoId, setUltimoId] = useState<string | null>(null)
  const [mensagem, setMensagem] = useState<string | null>(null)

  const hoje = useMemo(
    () => resumir(filtrar(estado.lancamentos, intervaloDe('dia', new Date()))),
    [estado.lancamentos],
  )

  const visiveis = estado.atalhos
    .filter((a) => a.tipo === tipo)
    .sort((a, b) => a.ordem - b.ordem)

  async function confirmar(dados: {
    categoria: string
    valor: number
    pagamento: Parameters<typeof store.adicionar>[0]['pagamento']
    descricao?: string
  }) {
    const alvo = selecionado
    setSelecionado(null)
    if (!alvo) return

    const { ok, lancamento } = await store.adicionar({ tipo: alvo.tipo, ...dados })
    if (ok) {
      setUltimoId(lancamento.id)
      setMensagem(
        `${alvo.tipo === 'ganho' ? 'Ganho' : 'Gasto'} de ${formatar(lancamento.valor)} lançado`,
      )
    }
  }

  async function desfazer() {
    if (ultimoId) await store.excluir(ultimoId)
    setUltimoId(null)
    setMensagem(null)
  }

  return (
    <div className="tela">
      <div className="resumo">
        <div>
          <div className="resumo-linha">Hoje</div>
          <div className="resumo-saldo">{formatar(hoje.lucro)}</div>
          <div className="resumo-linha">
            <span style={{ color: 'var(--ganho)' }}>+{formatar(hoje.entradas)}</span>
            {'  '}
            <span style={{ color: 'var(--gasto)' }}>−{formatar(hoje.saidas)}</span>
          </div>
        </div>
        <button onClick={onAbrirAjustes} aria-label="Ajustes" style={{ fontSize: 24 }}>
          ⚙
        </button>
      </div>

      <div className="grade">
        {visiveis.map((a) => (
          <BotaoAtalho key={a.id} atalho={a} onSelecionar={setSelecionado} />
        ))}
      </div>

      <div className="rodape">
        <button aria-pressed={tipo === 'ganho'} onClick={() => setTipo('ganho')}>
          + Ganho
        </button>
        <button aria-pressed={tipo === 'gasto'} onClick={() => setTipo('gasto')}>
          − Gasto
        </button>
        <button onClick={onAbrirRelatorios}>Relatórios</button>
      </div>

      {selecionado && (
        <PainelConfirmacao
          atalho={selecionado}
          onConfirmar={confirmar}
          onCancelar={() => setSelecionado(null)}
        />
      )}

      {estado.erro && (
        <Aviso mensagem={estado.erro} tom="erro" onFechar={() => store.limparErro()} />
      )}

      {!estado.erro && mensagem && (
        <Aviso
          mensagem={mensagem}
          acao="Desfazer"
          onAcao={desfazer}
          onFechar={() => setMensagem(null)}
          tom="sucesso"
        />
      )}
    </div>
  )
}
```

- [ ] **Step 7: Ligar tudo em `src/App.tsx` e `src/main.tsx`**

`src/App.tsx`:

```tsx
import { useEffect, useState } from 'react'
import { repositorioNativo } from './dados/repositorioNativo'
import { criarStore } from './estado/store'
import { useEstado } from './estado/useEstado'
import { Inicio } from './telas/Inicio'

const store = criarStore(repositorioNativo)

type Rota = 'inicio' | 'relatorios' | 'ajustes'

export function App() {
  const estado = useEstado(store)
  const [rota, setRota] = useState<Rota>('inicio')

  useEffect(() => {
    void store.iniciar()
  }, [])

  // Continuação visual do splash nativo: mesma marca, mesmo fundo, sem piscada.
  if (!estado.pronto) {
    return (
      <div className="abertura">
        <img src="/marca.png" alt="o salão" />
      </div>
    )
  }

  if (rota === 'inicio') {
    return (
      <Inicio
        store={store}
        onAbrirRelatorios={() => setRota('relatorios')}
        onAbrirAjustes={() => setRota('ajustes')}
      />
    )
  }

  // Telas adicionadas nas Tasks 8 e 9.
  return (
    <div className="tela">
      <button onClick={() => setRota('inicio')}>← Voltar</button>
    </div>
  )
}
```

`src/main.tsx` permanece como na Task 1.

- [ ] **Step 8: Verificar no navegador**

Run: `npx tsc --noEmit && npm test && npm run dev`
Expected: sem erros de tipo, testes passando, e em `http://localhost:5173` (com o navegador em modo celular) é possível lançar um ganho em dois toques, ver o saldo do dia mudar e desfazer pelo aviso. Recarregar a página mantém o lançamento.

- [ ] **Step 9: Commit**

```bash
git add src/componentes/ src/telas/Inicio.tsx src/App.tsx src/estilos.css
git commit -m "feat: tela inicial com atalhos, confirmação em dois toques e desfazer"
```

---

### Task 8: Tela de Relatórios

**Files:**
- Create: `src/telas/Relatorios.tsx`
- Modify: `src/App.tsx`, `src/estilos.css`

**Interfaces:**
- Consumes: `Granularidade`, `intervaloDe`, `deslocar`, `rotularPeriodo`, `filtrar`, `resumir` de `src/dominio/periodo.ts`; `formatar` de `src/dominio/dinheiro.ts`; `Store`, `useEstado`
- Produces: `Relatorios({ store, onVoltar }: { store: Store; onVoltar: () => void })`

Comportamento:

- Abas `Dia` / `Semana` / `Mês`; trocar de aba mantém a data de referência.
- `‹` e `›` deslocam a referência; `›` fica desabilitado quando a referência já contém hoje.
- Manter pressionado um lançamento da lista (500 ms) abre confirmação de exclusão.
- Sem lançamentos no período, mostra "Nenhum lançamento neste período".
- A linha do lançamento mostra a descrição sob a data e a forma de pagamento, quando houver.

- [ ] **Step 1: Acrescentar estilos em `src/estilos.css`**

```css
.abas { display: flex; gap: 8px; }
.abas button {
  flex: 1;
  border: 1px solid var(--borda);
  border-radius: var(--raio);
  background: var(--superficie);
  font-weight: 600;
}
.abas button[aria-pressed='true'] {
  background: var(--acento);
  color: #1b1509;
  border-color: var(--acento);
}

.navegacao { display: flex; align-items: center; justify-content: space-between; }
.navegacao span { font-weight: 600; }
.navegacao button { min-width: 56px; font-size: 22px; }
.navegacao button:disabled { opacity: 0.3; }

.totais { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.total {
  background: var(--superficie);
  border: 1px solid var(--borda);
  border-radius: var(--raio);
  padding: 12px;
}
.total-rotulo { font-size: 12px; color: var(--texto-fraco); }
.total-valor { font-size: 18px; font-weight: 700; margin-top: 4px; }

.secao { font-size: 13px; color: var(--texto-fraco); margin-top: 8px; }

.linha {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--borda);
}
.linha-detalhe { font-size: 13px; color: var(--texto-fraco); }
.rolagem { flex: 1; overflow-y: auto; }
.vazio { color: var(--texto-fraco); padding: 24px 0; text-align: center; }
```

- [ ] **Step 2: Criar `src/telas/Relatorios.tsx`**

```tsx
import { useMemo, useRef, useState } from 'react'
import { formatar } from '../dominio/dinheiro'
import type { Granularidade } from '../dominio/periodo'
import { deslocar, filtrar, intervaloDe, resumir, rotularPeriodo } from '../dominio/periodo'
import type { Lancamento, Pagamento } from '../dominio/tipos'
import type { Store } from '../estado/store'
import { useEstado } from '../estado/useEstado'

const ABAS: { valor: Granularidade; rotulo: string }[] = [
  { valor: 'dia', rotulo: 'Dia' },
  { valor: 'semana', rotulo: 'Semana' },
  { valor: 'mes', rotulo: 'Mês' },
]

const NOME_PAGAMENTO: Record<Pagamento, string> = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  cartao: 'Cartão',
}

function horaDe(ts: number): string {
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export function Relatorios({ store, onVoltar }: { store: Store; onVoltar: () => void }) {
  const estado = useEstado(store)
  const [granularidade, setGranularidade] = useState<Granularidade>('dia')
  const [referencia, setReferencia] = useState(() => new Date())
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)

  const intervalo = useMemo(
    () => intervaloDe(granularidade, referencia),
    [granularidade, referencia],
  )
  const doPeriodo = useMemo(
    () => filtrar(estado.lancamentos, intervalo),
    [estado.lancamentos, intervalo],
  )
  const resumo = useMemo(() => resumir(doPeriodo), [doPeriodo])
  const lista = useMemo(() => [...doPeriodo].sort((a, b) => b.ts - a.ts), [doPeriodo])

  const noFuturo = intervalo.fim > Date.now()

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
      <div className="navegacao">
        <button onClick={onVoltar} aria-label="Voltar">←</button>
        <span>Relatórios</span>
        <span style={{ minWidth: 56 }} />
      </div>

      <div className="abas">
        {ABAS.map((aba) => (
          <button
            key={aba.valor}
            aria-pressed={granularidade === aba.valor}
            onClick={() => setGranularidade(aba.valor)}
          >
            {aba.rotulo}
          </button>
        ))}
      </div>

      <div className="navegacao">
        <button
          onClick={() => setReferencia(deslocar(granularidade, referencia, -1))}
          aria-label="Período anterior"
        >
          ‹
        </button>
        <span>{rotularPeriodo(granularidade, referencia, new Date())}</span>
        <button
          onClick={() => setReferencia(deslocar(granularidade, referencia, 1))}
          disabled={noFuturo}
          aria-label="Próximo período"
        >
          ›
        </button>
      </div>

      <div className="totais">
        <div className="total">
          <div className="total-rotulo">Entradas</div>
          <div className="total-valor" style={{ color: 'var(--ganho)' }}>
            {formatar(resumo.entradas)}
          </div>
        </div>
        <div className="total">
          <div className="total-rotulo">Saídas</div>
          <div className="total-valor" style={{ color: 'var(--gasto)' }}>
            {formatar(resumo.saidas)}
          </div>
        </div>
        <div className="total">
          <div className="total-rotulo">Lucro</div>
          <div className="total-valor">{formatar(resumo.lucro)}</div>
        </div>
      </div>

      <div className="rolagem">
        {doPeriodo.length === 0 && <div className="vazio">Nenhum lançamento neste período.</div>}

        {resumo.porCategoria.length > 0 && (
          <>
            <div className="secao">Por categoria</div>
            {resumo.porCategoria.map((c) => (
              <div className="linha" key={`${c.tipo}-${c.categoria}`}>
                <span>{c.categoria}</span>
                <span style={{ color: c.tipo === 'ganho' ? 'var(--ganho)' : 'var(--gasto)' }}>
                  {c.tipo === 'ganho' ? '+' : '−'}
                  {formatar(c.total)}
                </span>
              </div>
            ))}
          </>
        )}

        {resumo.porPagamento.length > 0 && (
          <>
            <div className="secao">Por forma de pagamento</div>
            {resumo.porPagamento.map((p) => (
              <div className="linha" key={p.pagamento}>
                <span>{NOME_PAGAMENTO[p.pagamento]}</span>
                <span className="linha-detalhe">
                  +{formatar(p.entradas)} · −{formatar(p.saidas)}
                </span>
              </div>
            ))}
          </>
        )}

        {lista.length > 0 && (
          <>
            <div className="secao">Lançamentos (segure para excluir)</div>
            {lista.map((l) => (
              <div
                className="linha"
                key={l.id}
                onPointerDown={() => pressionar(l)}
                onPointerUp={soltar}
                onPointerLeave={soltar}
              >
                <span>
                  <span className="linha-nome">{l.categoria}</span>
                  <div className="linha-detalhe">
                    {horaDe(l.ts)} · {NOME_PAGAMENTO[l.pagamento]}
                  </div>
                  {l.descricao && <div className="linha-detalhe">{l.descricao}</div>}
                </span>
                <span style={{ color: l.tipo === 'ganho' ? 'var(--ganho)' : 'var(--gasto)' }}>
                  {l.tipo === 'ganho' ? '+' : '−'}
                  {formatar(l.valor)}
                </span>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Ligar a rota em `src/App.tsx`**

Substitua o bloco de fallback (o `return` final com "← Voltar") por:

```tsx
  if (rota === 'relatorios') {
    return <Relatorios store={store} onVoltar={() => setRota('inicio')} />
  }

  // Tela de Ajustes adicionada na Task 9.
  return (
    <div className="tela">
      <button onClick={() => setRota('inicio')}>← Voltar</button>
    </div>
  )
```

E acrescente o import no topo:

```tsx
import { Relatorios } from './telas/Relatorios'
```

- [ ] **Step 4: Verificar no navegador**

Run: `npx tsc --noEmit && npm run dev`
Expected: lançar alguns ganhos e gastos, abrir Relatórios, alternar Dia/Semana/Mês, navegar com `‹`, confirmar que `›` fica desabilitado no período atual, e excluir um lançamento segurando a linha.

- [ ] **Step 5: Commit**

```bash
git add src/telas/Relatorios.tsx src/App.tsx src/estilos.css
git commit -m "feat: relatórios por dia, semana e mês com exclusão de lançamento"
```

---

### Task 9: Tela de Ajustes e exportação

**Files:**
- Create: `src/telas/Ajustes.tsx`
- Modify: `src/App.tsx`, `src/estilos.css`

**Interfaces:**
- Consumes: `gerarCsv` de `src/dados/csv.ts`; `paraCentavos`, `formatarSemSimbolo` de `src/dominio/dinheiro.ts`; `Store`, `useEstado`; `Filesystem`, `Directory`, `Encoding` de `@capacitor/filesystem`; `Share` de `@capacitor/share`
- Produces: `Ajustes({ store, onVoltar }: { store: Store; onVoltar: () => void })`

Comportamento:

- Lista os atalhos agrupados por tipo, com campos de rótulo e valor editáveis na própria linha.
- `↑` e `↓` reordenam dentro do grupo; `✕` remove com confirmação.
- `+ Adicionar` cria um atalho novo no fim do grupo, com rótulo vazio e valor 0.
- `Salvar` grava tudo de uma vez; rótulos vazios são recusados.
- `Exportar CSV` escreve um arquivo em Documentos e abre a folha de compartilhamento do Android. No navegador, cai para download de arquivo.

- [ ] **Step 1: Acrescentar estilos em `src/estilos.css`**

```css
.ajuste {
  display: grid;
  grid-template-columns: 1fr 96px auto auto auto;
  gap: 8px;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid var(--borda);
}
.ajuste input {
  background: var(--superficie-alta);
  border: 1px solid var(--borda);
  border-radius: 10px;
  color: var(--texto);
  padding: 12px 10px;
  font: inherit;
  min-width: 0;
}
.ajuste button { min-width: 40px; min-height: 44px; color: var(--texto-fraco); }
.acoes { display: flex; gap: 10px; }
.acoes button {
  flex: 1;
  background: var(--superficie);
  border: 1px solid var(--borda);
  border-radius: var(--raio);
  font-weight: 600;
}
.acoes button.primario { background: var(--acento); color: #1b1509; border-color: var(--acento); }
```

- [ ] **Step 2: Criar `src/telas/Ajustes.tsx`**

```tsx
import { useState } from 'react'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { gerarCsv } from '../dados/csv'
import { formatarSemSimbolo, paraCentavos } from '../dominio/dinheiro'
import type { Atalho, Tipo } from '../dominio/tipos'
import type { Store } from '../estado/store'
import { useEstado } from '../estado/useEstado'

interface Rascunho {
  id: string
  tipo: Tipo
  rotulo: string
  valor: string
}

function paraRascunho(a: Atalho): Rascunho {
  return {
    id: a.id,
    tipo: a.tipo,
    rotulo: a.rotulo,
    valor: a.valorPadrao > 0 ? formatarSemSimbolo(a.valorPadrao) : '',
  }
}

export function Ajustes({ store, onVoltar }: { store: Store; onVoltar: () => void }) {
  const estado = useEstado(store)
  const [rascunhos, setRascunhos] = useState<Rascunho[]>(() =>
    [...estado.atalhos]
      .sort((a, b) => (a.tipo === b.tipo ? a.ordem - b.ordem : a.tipo === 'ganho' ? -1 : 1))
      .map(paraRascunho),
  )
  const [aviso, setAviso] = useState<string | null>(null)

  function atualizar(id: string, mudanca: Partial<Rascunho>) {
    setRascunhos((atuais) =>
      atuais.map((r) => (r.id === id ? { ...r, ...mudanca } : r)),
    )
  }

  function mover(id: string, direcao: -1 | 1) {
    setRascunhos((atuais) => {
      const alvo = atuais.find((r) => r.id === id)
      if (!alvo) return atuais
      const grupo = atuais.filter((r) => r.tipo === alvo.tipo)
      const i = grupo.indexOf(alvo)
      const j = i + direcao
      if (j < 0 || j >= grupo.length) return atuais
      const reordenado = [...grupo]
      reordenado[i] = grupo[j]
      reordenado[j] = grupo[i]
      const outros = atuais.filter((r) => r.tipo !== alvo.tipo)
      return alvo.tipo === 'ganho' ? [...reordenado, ...outros] : [...outros, ...reordenado]
    })
  }

  function remover(id: string) {
    const alvo = rascunhos.find((r) => r.id === id)
    if (!alvo) return
    if (!window.confirm(`Remover o atalho "${alvo.rotulo}"? Os lançamentos já feitos continuam no histórico.`)) return
    setRascunhos((atuais) => atuais.filter((r) => r.id !== id))
  }

  function adicionar(tipo: Tipo) {
    const novo: Rascunho = { id: `n-${Date.now()}`, tipo, rotulo: '', valor: '' }
    setRascunhos((atuais) => {
      const doTipo = atuais.filter((r) => r.tipo === tipo)
      const outros = atuais.filter((r) => r.tipo !== tipo)
      const juntos = [...doTipo, novo]
      return tipo === 'ganho' ? [...juntos, ...outros] : [...outros, ...juntos]
    })
  }

  async function salvar() {
    if (rascunhos.some((r) => r.rotulo.trim() === '')) {
      setAviso('Todo atalho precisa de um nome.')
      return
    }
    if (rascunhos.some((r) => r.valor.trim() !== '' && paraCentavos(r.valor) === null)) {
      setAviso('Há um valor inválido.')
      return
    }

    const contador = { ganho: 0, gasto: 0 }
    const atalhos: Atalho[] = rascunhos.map((r) => ({
      id: r.id,
      tipo: r.tipo,
      rotulo: r.rotulo.trim(),
      valorPadrao: r.valor.trim() === '' ? 0 : (paraCentavos(r.valor) ?? 0),
      ordem: contador[r.tipo]++,
    }))

    const ok = await store.salvarAtalhos(atalhos)
    setAviso(ok ? 'Atalhos salvos.' : 'Não foi possível salvar.')
  }

  async function exportar() {
    const csv = gerarCsv(estado.lancamentos)
    const nome = `caixa-salão.csv`
    try {
      const arquivo = await Filesystem.writeFile({
        path: nome,
        data: csv,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      })
      await Share.share({ title: 'Lançamentos', url: arquivo.uri })
    } catch {
      // No navegador não há Filesystem nativo: baixa o arquivo.
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = nome
      link.click()
      URL.revokeObjectURL(url)
    }
  }

  const grupos: { tipo: Tipo; titulo: string }[] = [
    { tipo: 'ganho', titulo: 'Ganhos' },
    { tipo: 'gasto', titulo: 'Gastos' },
  ]

  return (
    <div className="tela">
      <div className="navegacao">
        <button onClick={onVoltar} aria-label="Voltar">←</button>
        <span>Ajustes</span>
        <span style={{ minWidth: 56 }} />
      </div>

      <div className="rolagem">
        {grupos.map((g) => (
          <div key={g.tipo}>
            <div className="secao">{g.titulo}</div>
            {rascunhos
              .filter((r) => r.tipo === g.tipo)
              .map((r) => (
                <div className="ajuste" key={r.id}>
                  <input
                    value={r.rotulo}
                    placeholder="Nome"
                    aria-label="Nome do atalho"
                    onChange={(e) => atualizar(r.id, { rotulo: e.target.value })}
                  />
                  <input
                    value={r.valor}
                    placeholder="livre"
                    inputMode="decimal"
                    aria-label="Valor padrão"
                    onChange={(e) => atualizar(r.id, { valor: e.target.value })}
                  />
                  <button onClick={() => mover(r.id, -1)} aria-label="Subir">↑</button>
                  <button onClick={() => mover(r.id, 1)} aria-label="Descer">↓</button>
                  <button onClick={() => remover(r.id)} aria-label="Remover">✕</button>
                </div>
              ))}
            <button onClick={() => adicionar(g.tipo)} style={{ color: 'var(--acento)' }}>
              + Adicionar
            </button>
          </div>
        ))}

        {aviso && <div className="secao">{aviso}</div>}
      </div>

      <div className="acoes">
        <button onClick={exportar}>Exportar CSV</button>
        <button className="primario" onClick={salvar}>Salvar</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Ligar a rota em `src/App.tsx`**

Substitua o bloco de fallback pelo destino real:

```tsx
  return <Ajustes store={store} onVoltar={() => setRota('inicio')} />
```

E acrescente o import no topo:

```tsx
import { Ajustes } from './telas/Ajustes'
```

- [ ] **Step 4: Verificar no navegador**

Run: `npx tsc --noEmit && npm test && npm run dev`
Expected: em Ajustes, renomear "Corte" para "Corte Social", mudar o valor para 40, salvar, voltar e ver o atalho atualizado na tela inicial. Recarregar a página mantém a mudança. "Exportar CSV" baixa um arquivo que abre no Excel com as colunas separadas.

- [ ] **Step 5: Commit**

```bash
git add src/telas/Ajustes.tsx src/App.tsx src/estilos.css
git commit -m "feat: ajustes de atalhos e exportação em CSV"
```

---

### Task 10: Empacotar como APK Android

**Files:**
- Create: `capacitor.config.ts`, `recursos/icone.svg`, `scripts/gerar-icone.mjs`
- Create (gerado pelo Capacitor): `android/`
- Modify: `package.json` (scripts de build Android)

**Interfaces:**
- Consumes: `dist/` produzido por `npm run build`
- Produces: `android/app/build/outputs/apk/debug/app-debug.apk`

Pré-requisito: o script de instalação do toolchain já rodou e `~/.local/android-toolchain/env.sh` existe. Todo comando desta tarefa roda depois de `source ~/.local/android-toolchain/env.sh`.

- [ ] **Step 1: Confirmar o toolchain**

```bash
source ~/.local/android-toolchain/env.sh
java -version && sdkmanager --list_installed
```
Expected: JDK 17 e os pacotes `platform-tools`, `platforms;android-35`, `build-tools;35.0.0` listados.

- [ ] **Step 2: Criar `capacitor.config.ts`**

```ts
import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'o `appId` de `marca.json`',
  appName: 'o salão',
  webDir: 'dist',
  android: {
    backgroundColor: '#131211',
  },
}

export default config
```

- [ ] **Step 3: Gerar o projeto Android**

```bash
source ~/.local/android-toolchain/env.sh
npm run build
npx cap add android
npx cap sync android
```
Expected: pasta `android/` criada, sem erro de sincronização. Os plugins `preferences`, `share` e `filesystem` aparecem na saída do `sync`.

- [ ] **Step 4: Gerar ícone e splash a partir do logo da salão**

O logo da o salão está em `o logo indicado em marca.json` e o script `scripts/aplicar-marca.mjs` já
existe (escrito junto com a tela de abertura). Ele transforma a luminância do JPEG em
canal alfa, o que remove a parede escura preservando as bordas macias do spray, e produz
`public/marca.png`, `recursos/splash.png`, `recursos/icon.png`, `icon-foreground.png` e
`icon-background.png`.

```bash
node scripts/aplicar-marca.mjs
npx @capacitor/assets generate --android --assetPath recursos
npx cap sync android
```

Expected: `android/app/src/main/res/` recebe os `mipmap` do ícone e os `drawable` do
splash. Confira olhando `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png`.

`@capacitor/assets` e `sharp` já estão instalados como dependências de desenvolvimento.

- [ ] **Step 4B: Configurar o splash nativo**

Em `capacitor.config.ts`, acrescentar o plugin. `launchAutoHide: false` entrega ao app a
decisão de quando esconder o splash, o que evita a piscada entre o splash nativo e a tela
de abertura do app:

```ts
  plugins: {
    SplashScreen: {
      backgroundColor: '#131211',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      launchAutoHide: false,
    },
  },
```

Instalar o plugin e, em `src/main.tsx`, esconder o splash assim que o React montar:

```bash
npm install @capacitor/splash-screen
```

```tsx
import { SplashScreen } from '@capacitor/splash-screen'

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// A tela de abertura do app mostra a mesma marca sobre o mesmo fundo, então
// esconder o splash nativo aqui não produz piscada.
void SplashScreen.hide()
```


- [ ] **Step 5: Acrescentar os scripts de build ao `package.json`**

No bloco `"scripts"`, acrescente:

```json
    "android:sync": "npm run build && npx cap sync android",
    "android:apk": "npm run android:sync && cd android && ./gradlew assembleDebug"
```

- [ ] **Step 6: Gerar o APK**

```bash
source ~/.local/android-toolchain/env.sh
npm run android:apk
ls -lh android/app/build/outputs/apk/debug/app-debug.apk
```
Expected: `BUILD SUCCESSFUL` e um arquivo `app-debug.apk` de alguns megabytes.

O primeiro build baixa o Gradle e as dependências do Android; leva vários minutos. Builds seguintes são rápidos.

- [ ] **Step 7: Copiar o APK para um lugar acessível pelo Windows**

```bash
cp android/app/build/outputs/apk/debug/app-debug.apk /mnt/c/Users/$(cmd.exe /c 'echo %USERNAME%' 2>/dev/null | tr -d '\r')/Downloads/caixa-salão.apk 2>/dev/null \
  || cp android/app/build/outputs/apk/debug/app-debug.apk ~/caixa-salão.apk
ls -lh ~/caixa-salão.apk /mnt/c/Users/*/Downloads/caixa-salão.apk 2>/dev/null
```
Expected: o APK aparece em Downloads do Windows (ou na home do WSL, como alternativa), pronto para transferir ao celular.

- [ ] **Step 8: Escrever o `README.md`**

```markdown
# Caixa da Salão

App Android para registrar ganhos e gastos da salão e ver relatórios por dia,
semana e mês. Sem login e sem internet: os dados ficam no aparelho.

## Instalar no celular

1. Copie `caixa-salão.apk` para o celular.
2. Abra o arquivo. O Android vai pedir permissão para instalar de fonte desconhecida — autorize.
3. O app aparece como "Caixa da Salão".

## Usar

- **Lançar:** toque no serviço (ex.: Corte) e escolha a forma de pagamento. Pronto.
  O valor pode ser ajustado antes de confirmar. "Outro" aceita descrição e valor livres.
- **Gasto:** toque em `− Gasto` para trocar o grid de atalhos, depois é igual.
- **Corrigir:** logo após lançar, use `Desfazer`. Depois disso, segure o lançamento
  na lista dentro de Relatórios.
- **Relatórios:** alterne Dia/Semana/Mês e navegue com `‹ ›`.
- **Ajustes:** edite nomes, valores e ordem dos atalhos, e exporte tudo em CSV.

## Backup

Não há nuvem. Use `Ajustes → Exportar CSV` de tempos em tempos e mande o arquivo
para o seu e-mail ou WhatsApp. Se o celular for perdido ou o app desinstalado, os
dados vão junto.

## Desenvolvimento

```bash
npm install
npm run dev        # abre no navegador
npm test           # testes de domínio e estado
```

Para gerar o APK, com JDK 17 e Android SDK instalados:

```bash
source ~/.local/android-toolchain/env.sh
npm run android:apk
```
```

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: empacotamento Android com Capacitor e instruções de uso"
```

---

### Task 11: Período livre nos relatórios

Alteração pedida depois do primeiro APK.

**Files:**
- Modify: `src/dominio/periodo.ts`
- Modify: `src/dominio/periodo.test.ts`
- Modify: `src/telas/Relatorios.tsx`
- Modify: `src/telas/telas.test.tsx`
- Modify: `src/estilos.css`

**Interfaces:**
- Consumes: `Intervalo`, `Granularidade` de `src/dominio/periodo.ts`
- Produces:
  - `intervaloEntre(inicio: Date, fim: Date): Intervalo` — do começo do dia `inicio` ao
    começo do dia seguinte a `fim`, de modo que o dia final entre inteiro
  - `contarDias(intervalo: Intervalo): number` — quantos dias o intervalo cobre
  - `paraCampoData(data: Date): string` e `deCampoData(texto: string): Date` — conversão
    entre `Date` local e o `yyyy-mm-dd` que o `input type="date"` usa

O horário de verão faz um dia ter 23 ou 25 horas, então `contarDias` não pode dividir
milissegundos por 86.400.000: precisa contar avançando data a data.

`deCampoData` não pode usar `new Date('2026-08-12')`, que o JavaScript lê como UTC e
devolve o dia anterior em fusos negativos como o do Brasil. Tem que montar a data pelos
componentes.

- [ ] **Step 1: Escrever os testes que falham**

Acrescentar em `src/dominio/periodo.test.ts`:

```ts
describe('intervaloEntre', () => {
  it('inclui o dia final inteiro', () => {
    const { inicio, fim } = intervaloEntre(new Date(2026, 7, 1), new Date(2026, 7, 15))
    expect(new Date(inicio)).toEqual(new Date(2026, 7, 1, 0, 0, 0, 0))
    // Fim exclusivo na meia-noite do dia 16: o dia 15 conta inteiro.
    expect(new Date(fim)).toEqual(new Date(2026, 7, 16, 0, 0, 0, 0))
  })

  it('aceita um único dia', () => {
    const { inicio, fim } = intervaloEntre(new Date(2026, 7, 12), new Date(2026, 7, 12))
    expect(fim - inicio).toBe(24 * 60 * 60 * 1000)
  })

  it('ignora a hora das datas recebidas', () => {
    const comHora = intervaloEntre(new Date(2026, 7, 1, 23, 59), new Date(2026, 7, 15, 8, 0))
    const semHora = intervaloEntre(new Date(2026, 7, 1), new Date(2026, 7, 15))
    expect(comHora).toEqual(semHora)
  })
})

describe('contarDias', () => {
  it('conta o dia final', () => {
    expect(contarDias(intervaloEntre(new Date(2026, 7, 1), new Date(2026, 7, 15)))).toBe(15)
    expect(contarDias(intervaloEntre(new Date(2026, 7, 12), new Date(2026, 7, 12)))).toBe(1)
  })

  it('conta dois meses seguidos', () => {
    // Julho tem 31 dias, agosto tem 31.
    expect(contarDias(intervaloEntre(new Date(2026, 6, 1), new Date(2026, 7, 31)))).toBe(62)
  })
})

describe('campos de data', () => {
  it('converte para o formato do input sem escorregar de dia', () => {
    expect(paraCampoData(new Date(2026, 7, 3))).toBe('2026-08-03')
  })

  it('lê o formato do input como data local', () => {
    // new Date('2026-08-03') seria UTC e voltaria para o dia 2 no Brasil.
    expect(deCampoData('2026-08-03')).toEqual(new Date(2026, 7, 3))
  })

  it('vai e volta sem perder o dia', () => {
    const dia = new Date(2026, 0, 1)
    expect(deCampoData(paraCampoData(dia))).toEqual(dia)
  })
})
```

Acrescentar o import no topo do arquivo de teste:

```ts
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
} from './periodo'
```

- [ ] **Step 2: Rodar e confirmar que falham**

Run: `npx vitest run src/dominio/periodo.test.ts`
Expected: FAIL — `intervaloEntre`, `contarDias`, `paraCampoData` e `deCampoData` não existem.

- [ ] **Step 3: Implementar em `src/dominio/periodo.ts`**

```ts
/** Intervalo entre dois dias, com o dia final incluído por inteiro. */
export function intervaloEntre(inicio: Date, fim: Date): Intervalo {
  const primeiro = meiaNoite(inicio)
  const seguinte = meiaNoite(fim)
  seguinte.setDate(seguinte.getDate() + 1)
  return { inicio: primeiro.getTime(), fim: seguinte.getTime() }
}

/**
 * Quantos dias o intervalo cobre. Avança data a data em vez de dividir
 * milissegundos, porque com horário de verão um dia pode ter 23 ou 25 horas.
 */
export function contarDias(intervalo: Intervalo): number {
  const cursor = new Date(intervalo.inicio)
  let dias = 0
  while (cursor.getTime() < intervalo.fim) {
    dias += 1
    cursor.setDate(cursor.getDate() + 1)
  }
  return dias
}

/** Formato que o `input type="date"` espera. */
export function paraCampoData(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${data.getFullYear()}-${mes}-${dia}`
}

/**
 * Lê o valor do `input type="date"` como data local. `new Date('2026-08-03')`
 * seria interpretado como UTC e cairia no dia anterior em fusos negativos.
 */
export function deCampoData(texto: string): Date {
  const [ano, mes, dia] = texto.split('-').map(Number)
  return new Date(ano, mes - 1, dia)
}
```

- [ ] **Step 4: Rodar e confirmar que passam**

Run: `npx vitest run src/dominio/periodo.test.ts`
Expected: PASS.

- [ ] **Step 5: Acrescentar os estilos dos campos de data**

Em `src/estilos.css`, depois do bloco `.periodo`:

```css
.intervalo {
  display: flex;
  gap: 8px;
}

.campo-data {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: var(--grafite);
  border: 1px solid var(--risco);
  border-radius: var(--raio);
  padding: 8px 10px;
}

.campo-data span {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--creme-fraco);
}

.campo-data input {
  background: none;
  border: none;
  color: var(--creme);
  font-family: inherit;
  font-size: 16px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 0;
  min-height: 32px;
}

/* O ícone de calendário do WebView nasce preto e some no fundo escuro. */
.campo-data input::-webkit-calendar-picker-indicator {
  filter: invert(1);
  opacity: 0.55;
}
```

- [ ] **Step 6: Ligar a aba em `src/telas/Relatorios.tsx`**

Trocar a lista de abas e o tipo do modo:

```tsx
type Modo = Granularidade | 'escolher'

const ABAS: { valor: Modo; rotulo: string }[] = [
  { valor: 'dia', rotulo: 'Dia' },
  { valor: 'semana', rotulo: 'Semana' },
  { valor: 'mes', rotulo: 'Mês' },
  { valor: 'escolher', rotulo: 'Escolher' },
]
```

Trocar o estado e o cálculo do intervalo:

```tsx
  const [modo, setModo] = useState<Modo>('dia')
  const [referencia, setReferencia] = useState(() => new Date())
  const [de, setDe] = useState(() => new Date())
  const [ate, setAte] = useState(() => new Date())

  const intervalo = useMemo(
    () =>
      modo === 'escolher'
        ? intervaloEntre(de, ate)
        : intervaloDe(modo, referencia),
    [modo, referencia, de, ate],
  )

  /** Ao entrar na aba, herda o período que estava sendo visto. */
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
```

Trocar o bloco de navegação de período por um dos dois, conforme o modo:

```tsx
      {modo === 'escolher' ? (
        <div className="intervalo">
          <label className="campo-data">
            <span>De</span>
            <input type="date" value={paraCampoData(de)} onChange={(e) => mudarDe(e.target.value)} />
          </label>
          <label className="campo-data">
            <span>Até</span>
            <input type="date" value={paraCampoData(ate)} onChange={(e) => mudarAte(e.target.value)} />
          </label>
        </div>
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

      {modo === 'escolher' && (
        <div className="periodo-nome" style={{ textAlign: 'center' }}>
          {contarDias(intervalo)} {contarDias(intervalo) === 1 ? 'dia' : 'dias'}
        </div>
      )}
```

E trocar `granularidade` por `modo` nos `aria-pressed` e no `onClick` das abas, que passa
a chamar `trocarModo`.

- [ ] **Step 7: Acrescentar o teste de fumaça da aba**

Em `src/telas/telas.test.tsx`, dentro de `describe('Relatorios')`:

```ts
  it('soma o período escolhido, com o dia final inteiro', async () => {
    const store = await storePronto([
      lancamentoDeHoje({ id: 'a', valor: 3500, ts: new Date(2026, 7, 1, 9, 0).getTime() }),
      lancamentoDeHoje({ id: 'b', valor: 2500, ts: new Date(2026, 7, 15, 23, 30).getTime() }),
      lancamentoDeHoje({ id: 'c', valor: 9900, ts: new Date(2026, 7, 16, 1, 0).getTime() }),
    ])

    const { container } = render(<Relatorios store={store} onVoltar={nada} />)
    fireEvent.click(screen.getByText('Escolher'))
    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-08-01' } })
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-08-15' } })

    // 35 + 25; o lançamento do dia 16 fica de fora.
    expect(container.querySelector('.total-valor.entrada')?.textContent).toBe('R$ 60,00')
    expect(screen.getByText('15 dias')).toBeDefined()
  })
```

Observação: `getByLabelText` funciona porque cada campo está dentro de um `<label>` que
contém o texto `De` / `Até`.

- [ ] **Step 8: Verificar tudo**

Run: `npx tsc --noEmit && npm test`
Expected: sem erros de tipo; toda a suíte passa.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: período livre nos relatórios"
```

---

### Task 12: Backup — cópia automática, envio, lembrete e restauração

**Files:**
- Create: `src/dados/backup.ts`
- Test: `src/dados/backup.test.ts`
- Create: `src/dados/copiaSeguranca.ts`
- Modify: `src/estado/store.ts`, `src/estado/store.test.ts`
- Modify: `src/telas/Ajustes.tsx`, `src/telas/Inicio.tsx`, `src/App.tsx`
- Modify: `src/telas/telas.test.tsx`, `src/estilos.css`

**Interfaces:**
- Consumes: `Lancamento`, `Atalho`, `Repositorio`
- Produces:
  - `interface Backup { app: string; versao: number; gerado: string; lancamentos: Lancamento[]; atalhos: Atalho[] }`
  - `montarBackup(dados: DadosPersistidos, gerado: Date): string`
  - `lerBackup(texto: string): { ok: true; backup: Backup } | { ok: false; erro: string }`
  - `nomeDoArquivo(gerado: Date): string` — `<assinatura>-backup-2026-08-12.json`
  - `criarStore(...)` ganha as opções `aoGravar?: (dados: DadosPersistidos) => void` e o
    estado passa a ter `ultimoEnvio: number | null`, com a ação `registrarEnvio()`
  - `restaurar(backup: Backup): Promise<boolean>` no store

A leitura precisa recusar arquivo de outro app, JSON quebrado e estrutura inesperada com
mensagem própria — restaurar lixo por cima dos lançamentos é pior que não restaurar.

- [ ] **Step 1: Escrever os testes que falham**

`src/dados/backup.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { lerBackup, montarBackup, nomeDoArquivo } from './backup'
import type { Lancamento } from '../dominio/tipos'

const lancamento: Lancamento = {
  id: '1', tipo: 'ganho', categoria: 'Corte', valor: 3500,
  pagamento: 'dinheiro', ts: 1_755_000_000_000,
}
const dados = { lancamentos: [lancamento], atalhos: [] }
const GERADO = new Date(2026, 7, 12, 16, 4)

describe('montarBackup', () => {
  it('marca o app e a versão do formato', () => {
    const b = JSON.parse(montarBackup(dados, GERADO))
    expect(b.app).toBe('a assinatura de marca.json')
    expect(b.versao).toBe(1)
    expect(b.lancamentos).toEqual([lancamento])
  })
})

describe('nomeDoArquivo', () => {
  it('usa a data para o arquivo não sobrescrever o anterior', () => {
    expect(nomeDoArquivo(GERADO)).toBe('<assinatura>-backup-2026-08-12.json')
  })
})

describe('lerBackup', () => {
  it('lê o que montarBackup escreveu', () => {
    const r = lerBackup(montarBackup(dados, GERADO))
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.backup.lancamentos).toEqual([lancamento])
  })

  it('recusa JSON quebrado', () => {
    const r = lerBackup('{ nao é json')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.erro).toMatch(/não é um backup|ilegível/i)
  })

  it('recusa arquivo de outro app', () => {
    const r = lerBackup(JSON.stringify({ app: 'outro', versao: 1, lancamentos: [], atalhos: [] }))
    expect(r.ok).toBe(false)
  })

  it('recusa estrutura sem as listas esperadas', () => {
    const r = lerBackup(JSON.stringify({ app: 'a assinatura de marca.json', versao: 1 }))
    expect(r.ok).toBe(false)
  })

  it('recusa versão futura desconhecida', () => {
    const r = lerBackup(JSON.stringify({
      app: 'a assinatura de marca.json', versao: 99, lancamentos: [], atalhos: [],
    }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.erro).toMatch(/versão/i)
  })
})
```

Acrescentar em `src/estado/store.test.ts`:

```ts
describe('restaurar', () => {
  it('substitui lançamentos e atalhos e persiste', async () => {
    const repo = criarRepositorioMemoria()
    const store = criarStore(repo, relogioFixo())
    await store.iniciar()
    await store.adicionar(CORTE)

    const novos = [{ id: 'z', tipo: 'ganho' as const, rotulo: 'Pezinho', valorPadrao: 1000, ordem: 0 }]
    const ok = await store.restaurar({
      app: 'a assinatura de marca.json', versao: 1, gerado: '',
      lancamentos: [], atalhos: novos,
    })

    expect(ok).toBe(true)
    expect(store.obter().lancamentos).toEqual([])
    expect((await repo.carregar()).atalhos).toEqual(novos)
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
})
```

- [ ] **Step 2: Rodar e confirmar que falham**

Run: `npx vitest run src/dados/backup.test.ts src/estado/store.test.ts`
Expected: FAIL — `./backup` não existe e o store não tem `restaurar` nem `aoGravar`.

- [ ] **Step 3: Implementar `src/dados/backup.ts`**

```ts
import type { Atalho, Lancamento } from '../dominio/tipos'
import type { DadosPersistidos } from './repositorio'

const ASSINATURA = 'a assinatura de marca.json'
const VERSAO = 1

export interface Backup {
  app: string
  versao: number
  gerado: string
  lancamentos: Lancamento[]
  atalhos: Atalho[]
}

export function montarBackup(dados: DadosPersistidos, gerado: Date): string {
  const backup: Backup = {
    app: ASSINATURA,
    versao: VERSAO,
    gerado: gerado.toISOString(),
    lancamentos: dados.lancamentos,
    atalhos: dados.atalhos,
  }
  return JSON.stringify(backup)
}

export function nomeDoArquivo(gerado: Date): string {
  const mes = String(gerado.getMonth() + 1).padStart(2, '0')
  const dia = String(gerado.getDate()).padStart(2, '0')
  return `<assinatura>-backup-${gerado.getFullYear()}-${mes}-${dia}.json`
}

type Leitura = { ok: true; backup: Backup } | { ok: false; erro: string }

/**
 * Restaurar um arquivo errado por cima dos lançamentos é pior que não
 * restaurar, então cada recusa tem motivo próprio.
 */
export function lerBackup(texto: string): Leitura {
  let cru: unknown
  try {
    cru = JSON.parse(texto)
  } catch {
    return { ok: false, erro: 'Esse arquivo está ilegível. Escolha um backup do app.' }
  }

  if (typeof cru !== 'object' || cru === null) {
    return { ok: false, erro: 'Esse arquivo não é um backup do app.' }
  }

  const b = cru as Partial<Backup>

  if (b.app !== ASSINATURA) {
    return { ok: false, erro: 'Esse arquivo não é um backup do o salão.' }
  }
  if (typeof b.versao !== 'number' || b.versao > VERSAO) {
    return {
      ok: false,
      erro: 'Esse backup veio de uma versão mais nova do app. Atualize o app para restaurar.',
    }
  }
  if (!Array.isArray(b.lancamentos) || !Array.isArray(b.atalhos)) {
    return { ok: false, erro: 'Esse backup está incompleto.' }
  }

  return {
    ok: true,
    backup: {
      app: b.app,
      versao: b.versao,
      gerado: typeof b.gerado === 'string' ? b.gerado : '',
      lancamentos: b.lancamentos,
      atalhos: b.atalhos,
    },
  }
}
```

- [ ] **Step 4: Implementar no store**

Acrescentar `ultimoEnvio` a `Estado`, a opção `aoGravar` a `criarStore`, e as ações. Em
`aplicar`, chamar `opcoes.aoGravar?.(dados)` **apenas** depois do `await` ter dado certo.
A chamada vai dentro de um `try/catch` próprio: a cópia é secundária e não pode derrubar
o lançamento.

```ts
    async restaurar(backup) {
      return aplicar({ lancamentos: backup.lancamentos, atalhos: backup.atalhos })
    },
```

`ultimoEnvio` é gravado numa terceira chave do repositório. Estender `DadosPersistidos`
com `ultimoEnvio?: number` e propagar nas duas implementações.

- [ ] **Step 5: Implementar `src/dados/copiaSeguranca.ts`**

```ts
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { montarBackup } from './backup'
import type { DadosPersistidos } from './repositorio'

const PASTA = 'o salão'
const ARQUIVO = `${PASTA}/backup.json`

/**
 * Grava uma cópia na pasta pública de Documentos. Fica fora do sandbox do app,
 * então sobrevive a desinstalar e a limpar os dados.
 *
 * Silenciosa de propósito: é uma cópia secundária, e anunciar a falha dela
 * junto ao lançamento faria o dono achar que perdeu o lançamento.
 */
export async function copiar(dados: DadosPersistidos): Promise<void> {
  try {
    await Filesystem.mkdir({ path: PASTA, directory: Directory.Documents, recursive: true })
  } catch {
    // Já existe, ou não há permissão. O writeFile abaixo decide.
  }

  try {
    await Filesystem.writeFile({
      path: ARQUIVO,
      data: montarBackup(dados, new Date()),
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true,
    })
  } catch {
    // Sem cópia desta vez. A próxima gravação tenta de novo.
  }
}
```

Em `src/App.tsx`, passar `aoGravar: (dados) => void copiar(dados)` ao `criarStore`.

- [ ] **Step 6: Bloco de backup nos Ajustes**

Substituir o rodapé de ações por um bloco com três botões e a data do último envio.
`Restaurar backup` é um `<input type="file" accept="application/json">` escondido dentro
de um `<label>` — o seletor de arquivos do Android abre sem plugin nativo.

Ao escolher o arquivo: `await arquivo.text()` → `lerBackup` → se falhar, mostrar `erro`;
se der certo, `window.confirm` com a contagem (`Restaurar 342 lançamentos e 10 atalhos de
12/08/2026? Os dados atuais serão substituídos.`) e então `store.restaurar`.

`Enviar backup` escreve o JSON em `Directory.Cache` com `nomeDoArquivo(new Date())`,
chama `Share.share`, e depois `store.registrarEnvio()`.

- [ ] **Step 7: Lembrete na tela inicial**

Em `src/telas/Inicio.tsx`, acima do rodapé:

```tsx
{diasSemEnvio !== null && diasSemEnvio >= 7 && estado.lancamentos.length > 0 && (
  <button className="lembrete" onClick={onEnviarBackup}>
    <span>{diasSemEnvio} dias sem backup</span>
    <span className="lembrete-acao">Enviar</span>
  </button>
)}
```

Com `ultimoEnvio === null` e havendo lançamentos, o texto é `Nenhum backup enviado ainda`.

```css
.lembrete {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  gap: 12px;
  background: var(--grafite);
  border: 1px solid var(--latao);
  border-radius: var(--raio);
  padding: 12px 14px;
  font-size: 14px;
  font-weight: 600;
  min-height: 48px;
}

.lembrete-acao {
  color: var(--latao);
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 12px;
}
```

- [ ] **Step 8: Teste de fumaça da restauração**

Em `src/telas/telas.test.tsx`, dentro de `describe('Ajustes')`: montar a tela, disparar
`fireEvent.change` no input de arquivo com um `File` contendo um backup válido, e
verificar que a confirmação aparece. Usar `vi.spyOn(window, 'confirm').mockReturnValue(true)`.

- [ ] **Step 9: Verificar tudo**

Run: `npx tsc --noEmit && npm test`

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat: backup automático, envio, lembrete e restauração"
```

---

### Task 13: Lançamento em data passada

**Files:**
- Modify: `src/dominio/tipos.ts`
- Create: `src/dominio/dataLancamento.ts`
- Test: `src/dominio/dataLancamento.test.ts`
- Modify: `src/estado/store.ts`, `src/estado/store.test.ts`
- Modify: `src/componentes/PainelConfirmacao.tsx`, `src/telas/Inicio.tsx`
- Modify: `src/telas/Relatorios.tsx`, `src/dados/csv.ts`, `src/dados/csv.test.ts`
- Modify: `src/estilos.css`, `src/telas/telas.test.tsx`

**Interfaces:**
- Consumes: `paraCampoData`, `deCampoData` de `src/dominio/periodo.ts` (Task 11)
- Produces:
  - `Lancamento` ganha `dataManual?: true`
  - `NovoLancamento` ganha `data?: Date` — quando presente, o lançamento é retroativo
  - `instanteDe(data: Date): number` — meio-dia da data escolhida
  - `ehFutura(data: Date, hoje: Date): boolean`
  - `ontem(hoje: Date): Date`

- [ ] **Step 1: Escrever os testes que falham**

`src/dominio/dataLancamento.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { ehFutura, instanteDe, ontem } from './dataLancamento'

describe('instanteDe', () => {
  it('grava ao meio-dia da data escolhida', () => {
    expect(new Date(instanteDe(new Date(2026, 7, 11)))).toEqual(new Date(2026, 7, 11, 12, 0, 0, 0))
  })

  it('ignora a hora que vier junto', () => {
    expect(instanteDe(new Date(2026, 7, 11, 23, 40))).toBe(instanteDe(new Date(2026, 7, 11)))
  })
})

describe('ehFutura', () => {
  const hoje = new Date(2026, 7, 12, 14, 30)

  it('aceita hoje e ontem', () => {
    expect(ehFutura(new Date(2026, 7, 12), hoje)).toBe(false)
    expect(ehFutura(new Date(2026, 7, 11), hoje)).toBe(false)
  })

  it('recusa amanhã', () => {
    expect(ehFutura(new Date(2026, 7, 13), hoje)).toBe(true)
  })

  it('compara por dia, não por instante', () => {
    // 23:00 de hoje ainda é hoje, mesmo sendo depois de "agora".
    expect(ehFutura(new Date(2026, 7, 12, 23, 0), hoje)).toBe(false)
  })
})

describe('ontem', () => {
  it('volta um dia, atravessando o mês', () => {
    expect(ontem(new Date(2026, 8, 1, 10, 0))).toEqual(new Date(2026, 7, 31))
  })
})
```

Acrescentar em `src/estado/store.test.ts`, dentro de `describe('adicionar')`:

```ts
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
```

E em `src/dados/csv.test.ts`:

```ts
  it('marca a coluna de data manual', () => {
    const retroativo = { ...base, dataManual: true as const }
    expect(gerarCsv([retroativo]).split('\r\n')[1]).toMatch(/;sim$/)
    expect(gerarCsv([base]).split('\r\n')[1]).toMatch(/;$/)
  })
```

O cabeçalho do CSV passa a terminar em `;data_manual`.

- [ ] **Step 2: Rodar e confirmar que falham**

Run: `npx vitest run src/dominio/dataLancamento.test.ts src/estado/store.test.ts src/dados/csv.test.ts`

- [ ] **Step 3: Implementar `src/dominio/dataLancamento.ts`**

```ts
/**
 * Instante gravado para um lançamento retroativo: meio-dia da data escolhida.
 *
 * Meia-noite não serve. Em virada de horário de verão aquele instante pode não
 * existir, e o lançamento escorregaria para fora do próprio dia no relatório.
 */
export function instanteDe(data: Date): number {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate(), 12).getTime()
}

/** Compara por dia: 23:00 de hoje ainda é hoje. */
export function ehFutura(data: Date, hoje: Date): boolean {
  const dia = new Date(data.getFullYear(), data.getMonth(), data.getDate())
  const referencia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  return dia.getTime() > referencia.getTime()
}

export function ontem(hoje: Date): Date {
  const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  d.setDate(d.getDate() - 1)
  return d
}
```

- [ ] **Step 4: Implementar no store e no CSV**

`NovoLancamento` ganha `data?: Date`. Em `adicionar`, separar o campo e derivar:

```ts
      const { descricao, data, ...resto } = novo
      const anotacao = descricao?.trim().slice(0, LIMITE_DESCRICAO)

      const lancamento: Lancamento = {
        ...resto,
        id: gerarId(),
        ts: data ? instanteDe(data) : agora(),
        ...(data ? { dataManual: true as const } : {}),
        ...(anotacao ? { descricao: anotacao } : {}),
      }
```

No CSV, acrescentar a coluna final `l.dataManual ? 'sim' : ''`.

- [ ] **Step 5: Caixa de seleção no painel**

Em `PainelConfirmacao`, abaixo do campo de descrição:

```tsx
        <label className="retroativo">
          <input
            type="checkbox"
            checked={outraData}
            onChange={(e) => {
              setOutraData(e.target.checked)
              if (e.target.checked) setData(ontem(new Date()))
            }}
          />
          <span>Lançar em outra data</span>
        </label>

        {outraData && (
          <input
            className="painel-campo"
            type="date"
            value={paraCampoData(data)}
            max={paraCampoData(new Date())}
            onChange={(e) => {
              const escolhida = deCampoData(e.target.value)
              // O seletor do Android respeita o max, mas digitação manual não.
              setData(ehFutura(escolhida, new Date()) ? new Date() : escolhida)
            }}
            aria-label="Data do lançamento"
          />
        )}
```

`confirmar` passa `...(outraData ? { data } : {})` para `onConfirmar`.

```css
.retroativo {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  font-size: 14px;
  font-weight: 600;
  color: var(--creme-fraco);
}

.retroativo input {
  width: 22px;
  height: 22px;
  accent-color: var(--latao);
}

.retroativo:has(input:checked) {
  color: var(--creme);
}
```

- [ ] **Step 6: Aviso com a data, e a lista mostrando "data manual"**

Em `Inicio`, quando o lançamento vier com data, o aviso diz
`Ganho de R$ 35,00 lançado em 11/08`.

Em `Relatorios`, na linha do lançamento:

```tsx
                  <div className="linha-detalhe">
                    {l.dataManual ? `${diaDe(l.ts)} · data manual` : horaDe(l.ts)}
                    {' · '}
                    {NOME_PAGAMENTO[l.pagamento]}
                  </div>
```

Com `diaDe` devolvendo só `dd/mm`. Sem isso, um lançamento retroativo apareceria como
tendo acontecido às 12:00 e ninguém saberia distinguir.

- [ ] **Step 7: Verificar e commitar**

Run: `npx tsc --noEmit && npm test`

```bash
git add -A
git commit -m "feat: lançamento em data passada"
```

---

### Task 14: Gráficos, filtro por toque e contagem de atendimentos

Referência visual: o mock aprovado (telas A, B, C e D). Aqui ficam as interfaces e as
decisões que o mock não mostra.

**Files:**
- Modify: `src/dominio/periodo.ts`, `src/dominio/periodo.test.ts`
- Create: `src/dominio/serie.ts`, `src/dominio/serie.test.ts`
- Create: `src/componentes/Rosca.tsx`, `Barras.tsx`, `LinhaDoDia.tsx`, `ListaServicos.tsx`
- Modify: `src/telas/Relatorios.tsx`, `src/estilos.css`, `src/telas/telas.test.tsx`

**Interfaces:**
- `LinhaCategoria` e `LinhaPagamento` ganham `quantidade: number`
- `Resumo` ganha `quantidade: number` (total de lançamentos de ganho) e
  `ticketMedio: number` (centavos; zero quando não houve ganho — nunca divisão por zero)
- `interface Filtro { categoria: string | null; pagamento: Pagamento | null }`
- `aplicarFiltro(lancamentos: Lancamento[], filtro: Filtro): Lancamento[]`
- `serieDiaria(lancamentos: Lancamento[], intervalo: Intervalo): { dia: number; entradas: number }[]`
  — **um ponto por dia do intervalo, inclusive os dias sem movimento**, senão a linha
  ligaria dois dias distantes como se fossem vizinhos
- `type Grafico = 'rosca' | 'barras' | 'linha'`, guardado nas preferências

**Decisões que o código precisa respeitar:**

1. **A cor vem da ordem do atalho, não do ranking.** `corDoServico(ordem)` indexa a rampa
   `['#f9c87b','#e1a948','#c78b09','#a77100','#855a00']` por `ordem % 5`. Se a cor viesse
   do ranking, filtrar repintaria os sobreviventes e a referência visual se perderia.
2. **A rampa foi validada** com `validate_palette.js --ordinal --mode dark`: matiz única,
   luminosidade monótona, degraus visíveis. Não trocar valores sem revalidar.
3. **Os totais respondem ao filtro.** Com "Corte" ativo, Entradas mostra o que os cortes
   renderam. Um total que ignora o filtro visível faz o dono ler um número errado achando
   que é o do período.
4. **Os gráficos mostram apenas ganhos.** Misturar saída na composição de faturamento não
   responde pergunta nenhuma; gastos seguem na quebra por categoria em lista.
5. **Fatia mínima de 1,5 px** no arco, para uma categoria de 0,4% não sumir e quebrar a
   correspondência com a legenda.
6. **Sem lançamentos no período, nenhum gráfico é desenhado** — só o estado vazio. Um
   anel vazio ou uma linha reta no zero parecem defeito.

- [ ] **Step 1:** testes de `serie.ts` e das novas somas em `resumir` (quantidade,
  ticketMedio, `aplicarFiltro`), rodar e ver falhar
- [ ] **Step 2:** implementar domínio, rodar e ver passar
- [ ] **Step 3:** componentes de gráfico em SVG inline, seguindo o mock
- [ ] **Step 4:** estado de filtro e seletor em `Relatorios`, com a preferência de gráfico
  persistida
- [ ] **Step 5:** teste de fumaça — tocar num serviço filtra a lista e muda os totais
- [ ] **Step 6:** `npx tsc --noEmit && npm test`, commit

---

## Verificação final

Depois da Task 10, confirme cada item rodando o comando indicado. Não marque nada sem ver a saída.

- [ ] `npm test` — todos os testes de `dominio`, `dados/csv` e `estado` passam
- [ ] `npx tsc --noEmit` — sem erros de tipo
- [ ] `npm run build` — gera `dist/` sem erro
- [ ] `ls -lh android/app/build/outputs/apk/debug/app-debug.apk` — o APK existe
- [ ] No celular, com o APK instalado: lançar um Corte em dinheiro em dois toques; fechar o app pelo gerenciador de tarefas; reabrir e confirmar que o lançamento continua no resumo de hoje (esta é a prova de que a persistência nativa funciona, e nenhum teste automatizado cobre isso)
