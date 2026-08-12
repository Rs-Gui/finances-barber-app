# Caixa de Salão — Design

**Data:** 2026-08-12
**Status:** Aprovado (design), aguardando plano de implementação

## Objetivo

App Android (APK instalável) para o dono de um salão registrar ganhos e gastos
do dia e ver relatórios por dia, semana e mês. Sem login, sem servidor, sem nuvem.
Os dados ficam no aparelho e sobrevivem entre sessões.

A meta que governa toda decisão: **velocidade de lançamento**. Abrir o app e
registrar uma entrada em dois toques. Qualquer campo adicional precisa se pagar.

## Fora de escopo

- Login, contas de usuário, sincronização entre aparelhos, backup em nuvem
- Separação por barbeiro e cálculo de comissão (decidido: caixa único)
- Agenda, clientes, estoque, fiscal/NFe
- iOS

## Decisões tomadas

| Decisão | Escolha | Motivo |
|---|---|---|
| Escopo do caixa | Caixa único da salão | Menos um toque por lançamento; relatório é o total da loja |
| Fluxo de lançamento | Atalho + tela de confirmação | Evita lançamento acidental e permite ajustar o valor na hora |
| Forma de pagamento | Obrigatória, escolhida na confirmação | Os 3 botões de pagamento *são* a confirmação — segue em 2 toques — e habilitam o fechamento de caixa em espécie |
| Descrição | Campo opcional em **todo** lançamento | Anotar "filho do seu João" não deveria exigir escolher o atalho "Outro" |
| Agrupamento no relatório | Sempre pelo rótulo do atalho | A descrição é anotação livre; se ela virasse categoria, cada anotação abriria uma linha nova e o relatório do mês viraria uma lista |
| Atalho sem valor fixo | Formas de pagamento desabilitadas até haver valor válido | Mostra que falta algo *antes* do toque, em vez de recusar depois |
| Marca | Logo da o salão no splash, na abertura e no ícone | Assets gerados por script a partir do JPEG original, para o recorte ser repetível |
| Período livre | Quarta aba nos relatórios, com data inicial e final | Dia/semana/mês não respondem "quinzena", "dois meses juntos" nem "do dia 3 ao dia 19" |
| Seletor de data | `input type="date"` nativo | Abre o calendário do próprio Android: familiar, uma mão só, e sem calendário próprio para manter |
| Data retroativa | Caixa de seleção no painel, só para trás | Cobre o "esqueci de lançar ontem" sem permitir inventar faturamento futuro |
| Hora do lançamento retroativo | Meio-dia da data escolhida | Meia-noite pode não existir em virada de horário de verão, e cairia fora do próprio dia |
| Stack | Capacitor + React + TypeScript (Vite) | Menor setup para gerar APK real; aproveita o Node já instalado |
| Persistência | Armazenamento nativo do Android (Capacitor Preferences) | Sobrevive a limpeza de cache do WebView e a atualização do APK |
| Valores monetários | Inteiros em centavos | Ponto flutuante acumula erro de centavo nas somas do mês |

## Marca e abertura

O app não tem marca própria: quem instala define a dele em `marca.json` (nome,
identificador, cores, logo). A seção de personalização está em
`docs/personalizacao.md`.

Os assets saem de `scripts/aplicar-marca.mjs`, nunca à mão: a luminância do logo vira
canal alfa, o que remove o fundo e **preserva as bordas macias** em vez de recortá-las
com serra. Sem logo, o script desenha a marca padrão — a barra listrada que também é a
assinatura visual do app.

| Arquivo | Uso |
|---|---|
| `public/marca.png` | Tela de abertura dentro do app |
| `recursos/splash.png` | Splash nativo do Android, 2732×2732 sobre a cor de fundo |
| `recursos/icon*.png` | Ícone do lançador |

Todos são **gerados e não versionados**: cada instalação tem os seus.

**A abertura é uma tela só, em dois pedaços.** O splash nativo aparece enquanto o Android
levanta a WebView; assim que o app assume, ele mostra a mesma marca sobre o mesmo fundo
enquanto lê os dados. Como imagem e fundo são idênticos nos dois momentos, a passagem não
pisca nem muda de cor.

A tela de abertura limita a altura da imagem, e não só a largura: um logo vertical
estouraria a tela se fosse escalado apenas pela largura.

## Telas

### 1. Início (tela de lançamento)

- Topo: resumo do dia — entradas, saídas e saldo.
- Meio: grid de atalhos de **ganho** (botões grandes, rótulo + valor padrão).
- Rodapé: dois botões grandes — `− Gasto` e `Relatórios`. Engrenagem de Ajustes no canto superior.
- `− Gasto` abre o grid de atalhos de **gasto** (mesmo componente, outra lista).

### 2. Confirmação (painel inferior)

Aberta ao tocar um atalho. Mostra:

- Nome da categoria
- Valor em destaque, editável ao toque (teclado numérico)
- Campo de descrição, **opcional e presente em todos os atalhos** (máx. 60 caracteres)
- Três botões: `Dinheiro`, `Pix`, `Cartão`

Tocar em uma forma de pagamento **salva e fecha**. Total: 2 toques no caminho feliz.
Mesma tela e mesma lógica para gasto — muda apenas o sinal e a cor.

**Atalho sem valor fixo** (`valorPadrao === 0`): a tela abre com o campo de valor vazio
e focado, o teclado numérico aberto, e as três formas de pagamento **desabilitadas**.
Elas só ficam tocáveis quando existe um valor válido maior que zero. Um atalho com valor
fixo abre com as formas já ativas, então segue em 2 toques.

A descrição é anotação livre e nunca substitui a categoria — nem no atalho "Outro". Ela
aparece na lista de lançamentos do relatório e no CSV, mas o agrupamento por categoria
continua somando pelo rótulo do atalho.

#### Lançamento em data passada

Uma caixa de seleção — `Lançar em outra data` — abre um campo de data quando marcada.
Serve para o esquecimento do dia anterior, que é o furo mais comum num caixa de balcão.

- **Só para trás.** O campo tem `max` na data de hoje, e o app recusa data futura mesmo
  que o seletor deixe escolher. Faturamento futuro não é esquecimento, é engano ou
  invenção.
- **Só a data, sem hora.** Quem lança depois não lembra o horário, e pedir isso seria
  inventar precisão que não existe.
- O lançamento é gravado ao **meio-dia** da data escolhida. Meia-noite não serve: em
  virada de horário de verão aquele instante pode não existir, e o lançamento cairia
  fora do próprio dia no relatório.
- Ao marcar a caixa, o campo já vem com **ontem** — quem marca está dizendo que não é
  hoje, então oferecer hoje seria um padrão inútil.
- O lançamento fica marcado com `dataManual`, e na lista do relatório o lugar da hora
  mostra `data manual`. Sem isso, um lançamento retroativo pareceria ter acontecido às
  12:00, e ninguém saberia distinguir.
- O aviso de confirmação diz a data: `Ganho de R$ 35,00 lançado em 11/08`.

### 3. Relatórios

- Abas: `Dia` · `Semana` · `Mês` · `Escolher`
- Setas `‹ ›` para navegar entre períodos (ontem, semana passada, mês passado)
- Cartões: Entradas, Saídas, Lucro do período
- Quebra por categoria (valor e proporção)
- Quebra por forma de pagamento — permite conferir o dinheiro em espécie no caixa
- Lista dos lançamentos do período, mais recente primeiro, com a descrição sob a linha
  quando houver

**Regras de período:** semana de segunda a domingo. Mês = mês do calendário.
Dia = 00:00 às 23:59 do fuso local do aparelho.

#### Aba "Escolher" — período livre

Responde às perguntas que dia/semana/mês não respondem: uma quinzena, dois meses somados,
do dia 3 ao dia 19. O intervalo escolhido é somado num relatório só, não comparado lado
a lado.

- No lugar das setas, dois campos: `De` e `Até`, cada um abrindo o calendário do Android.
- **O dia final entra inteiro.** "Até 15/08" inclui tudo que foi lançado no dia 15.
- Ao abrir a aba, os campos vêm preenchidos com o período que estava sendo visto. Vindo
  de "Mês · Agosto 2026", chegam como 01/08 e 31/08, prontos para ajuste.
- Datas invertidas são impossíveis: mexer no `De` para depois do `Até` empurra o `Até`
  junto, e vice-versa. Não existe estado inválido para o app recusar.
- O rótulo do período mostra o intervalo e **quantos dias ele tem** — `01/08 a 15/08 ·
  15 dias`. Sem isso não dá para saber se dois períodos escolhidos são comparáveis.
- As setas `‹ ›` não aparecem nesta aba: o intervalo é definido pelas datas, não por
  deslocamento.

### 4. Ajustes

- Editar atalhos: rótulo, valor padrão, tipo (ganho/gasto), ordem
- Adicionar e remover atalhos
- Exportar CSV de todos os lançamentos, via folha de compartilhamento do Android

## Modelo de dados

```
Lancamento {
  id:         string        // uuid
  tipo:       'ganho' | 'gasto'
  categoria:  string        // rótulo no momento do lançamento (cópia, não referência)
  valor:      number        // centavos, inteiro positivo
  pagamento:  'dinheiro' | 'pix' | 'cartao'
  ts:         number        // epoch ms, momento do lançamento
  descricao?: string        // anotação livre, opcional, máx. 60 caracteres
  dataManual?: true         // lançado em data passada; a hora não tem significado
}

Atalho {
  id:          string
  tipo:        'ganho' | 'gasto'
  rotulo:      string
  valorPadrao: number       // centavos
  ordem:       number
}
```

`categoria` é gravada como texto copiado do atalho, não como referência ao `Atalho`.
Assim, renomear ou apagar um atalho nos Ajustes não reescreve o histórico já lançado.

### Persistência

Duas chaves no armazenamento nativo:

- `lancamentos` — array JSON
- `atalhos` — array JSON

Gravação síncrona após cada mutação. Volume esperado (~30 lançamentos/dia) mantém o
arquivo abaixo de 1 MB por vários anos, o que torna desnecessário um banco de dados.

Na primeira execução, `atalhos` é semeado com:

- Ganhos: Corte R$ 35 · Barba R$ 25 · Corte+Barba R$ 55 · Sobrancelha R$ 15 · Outro
- Gastos: Produtos · Almoço · Energia · Aluguel · Outro

## Backup e restauração

O app não tem nuvem nem login, então os lançamentos existem em um lugar só. Três ameaças
distintas pedem três defesas distintas, e nenhuma delas cobre as outras.

| Ameaça | Defesa |
|---|---|
| Limpar dados do app, desinstalar sem querer | **Cópia automática** numa pasta pública do aparelho |
| Restauração de fábrica, celular perdido ou roubado | **Envio** da cópia para fora do aparelho |
| Restaurar depois de qualquer uma das duas | **Importação** do arquivo de volta |

A importação é o que faz as outras duas valerem alguma coisa. Sem ela existe exportação,
não backup: um arquivo que ninguém consegue transformar de volta num app funcionando.

### Formato

Um JSON com tudo que o app guarda, e não o CSV. O CSV existe para abrir no Excel e perde
informação no caminho de volta (ids, tipos). Os dois coexistem, com propósitos separados.

```
{
  "app": "a assinatura de marca.json",
  "versao": 1,
  "gerado": "2026-08-12T19:04:00.000Z",
  "lancamentos": [ ... ],
  "atalhos": [ ... ]
}
```

O campo `versao` permite que uma versão futura do app leia um backup antigo. Um arquivo
sem `app: "a assinatura de marca.json"` é recusado na importação com mensagem clara, em vez de
corromper os dados.

### Cópia automática (dentro do aparelho)

Depois de cada gravação bem-sucedida, o app escreve `o salão/backup.json` na pasta
pública de Documentos. Fica visível no app Arquivos e **sobrevive a desinstalar o app e a
limpar os dados**, porque não está no sandbox do app.

É uma cópia secundária: se ela falhar, o lançamento continua salvo e **o app não reporta
erro**. Confundir a falha da cópia com falha do lançamento assustaria à toa.

Não sobrevive a restauração de fábrica — para isso, só o envio.

### Envio (para fora do aparelho)

`Ajustes → Enviar backup` abre a folha de compartilhamento do Android com o arquivo:
WhatsApp para si mesmo, e-mail, Drive, o que o dono preferir. O app registra a data do
último envio.

**Lembrete:** passados 7 dias do último envio, e havendo lançamentos, a tela inicial
mostra uma linha discreta — `9 dias sem backup · Enviar` — acima do rodapé. Um toque abre
o compartilhamento. A linha some assim que o envio acontece.

O lembrete conta o **envio**, não a cópia automática. A cópia automática é contínua e
nunca deixaria o aviso aparecer, o que esconderia justamente o risco que importa.

### Importação

`Ajustes → Restaurar backup` abre o seletor de arquivos do Android. O arquivo escolhido
**substitui tudo** — lançamentos e atalhos. Não há mesclagem: juntar dois históricos exige
decidir o que fazer com lançamentos parecidos, e errar isso duplicaria faturamento no
relatório sem ninguém perceber.

Antes de gravar, o app mostra o que veio no arquivo e pede confirmação:

> Restaurar 342 lançamentos e 10 atalhos de 12/08/2026? Os dados atuais serão
> substituídos.

A escolha de substituir em vez de mesclar é o motivo de a confirmação dizer o número de
lançamentos: é a única chance de o dono perceber que escolheu o arquivo errado.

## Tratamento de erros e proteção contra perda

- **Desfazer:** após salvar, aviso por 5 segundos com ação `Desfazer`.
- **Excluir:** manter pressionado um lançamento na lista do relatório oferece exclusão,
  com confirmação.
- **Falha de gravação:** o lançamento permanece em memória e a tela informa o erro
  explicitamente. O app nunca reporta sucesso sem ter gravado.
- **Dados corrompidos na leitura:** se o JSON não puder ser lido, o app inicia com lista
  vazia e avisa, em vez de travar na abertura.
- **Backup:** exportação CSV é o único backup. Sem nuvem, perder o aparelho perde os
  dados — consequência aceita em troca da simplicidade.

## Arquitetura do código

Unidades pequenas, cada uma com um propósito e testável isoladamente:

| Módulo | Responsabilidade | Depende de |
|---|---|---|
| `domain/dinheiro` | Converter, formatar e somar centavos | nada |
| `domain/periodo` | Limites de dia/semana/mês; filtrar e agregar lançamentos | nada |
| `dados/repositorio` | Interface `carregar`/`salvar`; implementação nativa + implementação em memória | Capacitor |
| `estado/store` | Estado do app e ações (`adicionar`, `excluir`, `editarAtalhos`) | repositório |
| `telas/*` | As quatro telas | store |
| `componentes/*` | Botão de atalho, painel de confirmação, aviso de desfazer | nada |

As camadas de domínio não conhecem React nem Capacitor, o que permite testá-las sem
emulador e sem navegador.

## Testes

- `domain/dinheiro`: conversão, arredondamento e formatação em BRL
- `domain/periodo`: limites de dia/semana/mês, virada de mês, semana atravessando meses,
  agregação por categoria e por forma de pagamento
- `estado/store`: adicionar, desfazer, excluir e semeadura inicial, usando o repositório
  em memória

Sem testes automatizados de interface. A validação visual é feita rodando o app.

## Build e distribuição

1. Instalar JDK 17 e Android SDK command-line tools no WSL (~1,4 GB). Sem Android Studio.
2. `npm run build` gera o site; `npx cap sync android` copia para o projeto Android.
3. Gradle gera o APK em `android/app/build/outputs/apk/`.
4. APK assinado com chave de depuração, instalado por transferência direta ao aparelho.
   Sem publicação na Play Store.

## Riscos conhecidos

- **Perda total dos dados** se o aparelho for perdido ou o app desinstalado. Mitigação
  parcial: exportação CSV manual.
- **Fuso horário**: lançamentos usam o relógio do aparelho. Mudança de fuso reclassifica
  lançamentos entre dias. Irrelevante para uso em uma salão fixa.
- **Um único aparelho**: dois celulares operando o mesmo caixa gerariam dados divergentes,
  sem sincronização. Fora de escopo por decisão.
