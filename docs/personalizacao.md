# Fazer o app ficar com a cara do seu salão

Tudo que identifica o app está em **`marca.json`**, na raiz. Nenhum código precisa ser
tocado.

```json
{
  "nome": "Salão da Ana",
  "appId": "com.salaodaana.caixa",
  "assinaturaBackup": "salao-da-ana",
  "pastaBackup": "Salão da Ana",
  "logo": "recursos/logo.png",
  "cores": {
    "fundo": "#131211",
    "superficie": "#1c1a18",
    "superficieAlta": "#262320",
    "risco": "#35302b",
    "texto": "#f2ead9",
    "textoFraco": "#9a938a",
    "entrada": "#d9a441",
    "saida": "#c8402f",
    "saidaTexto": "#e8695a"
  }
}
```

Depois de editar:

```bash
npm run marca                                              # gera ícone e splash
npx @capacitor/assets generate --android --assetPath recursos
npm run android:apk
```

## O que cada campo faz

**`nome`** — o que aparece embaixo do ícone e no título. Livre.

**`appId`** — o identificador do pacote no Android, no formato `com.algo.caixa`. Precisa
ser único: dois apps com o mesmo `appId` não convivem no mesmo aparelho, e o segundo
substitui o primeiro.

> **Mudar o `appId` depois de instalado cria um app novo.** O Android identifica o app por
> ele. Trocando, o aparelho passa a ter dois apps, e os lançamentos ficam no antigo.
> Escolha antes de começar a usar.

**`assinaturaBackup`** — vai gravada dentro do arquivo de backup, e o app só restaura
arquivos da própria assinatura. É isso que impede alguém restaurar o caixa de um salão por
cima do de outro sem perceber. Use algo estável, em minúsculas e sem espaço.

> **Mudar depois torna os backups antigos irrestauráveis.** Eles continuam legíveis num
> editor de texto, mas o app os recusa.

**`pastaBackup`** — o nome da pasta em Documentos onde fica a cópia automática.

**`logo`** — caminho de uma imagem para virar ícone e splash. Deixe `""` para usar a marca
padrão do app.

**`cores`** — a paleta. Veja abaixo antes de trocar.

## Sobre o logo

O script espera **logo claro sobre fundo escuro** — o caso mais comum de placa e fachada.
Ele transforma o brilho da imagem em transparência, o que remove o fundo e preserva bordas
macias (spray, sombra, textura) em vez de recortá-las com serra.

- Formatos: PNG, JPEG, WebP. Quanto maior, melhor: a partir de 1000 px de largura.
- **Logo escuro sobre fundo claro não funciona** com esse recorte — ele apagaria o logo e
  manteria o fundo. Nesse caso, prepare um PNG com fundo já transparente; o script respeita
  a transparência que já existe.
- Qualquer proporção serve. A tela de abertura limita altura e largura, então logo alto,
  largo ou quadrado se acomodam sem estourar.

## Sobre as cores

A paleta padrão foi escolhida junto e as duas cores de dinheiro têm papel fixo:
**`entrada`** é o que entra, **`saida`** é o que sai. Trocar por outro par é livre, mas
duas coisas quebram fácil:

**Contraste.** `saidaTexto` existe separada de `saida` por um motivo: o vermelho que
funciona como preenchimento de barra fica fraco demais como texto pequeno sobre fundo
escuro. Se mudar uma, revise a outra.

**Os gráficos.** A rampa dos gráficos é derivada da cor de `entrada` e está fixa em
`src/componentes/graficos.ts`. Ela foi validada para daltonismo e contraste; trocar a cor
de entrada por um tom muito diferente pede revalidar a rampa também.

Um jeito seguro de começar: mude só `entrada` e `saida`, rode o app e veja. As cores de
fundo e texto foram escolhidas para uso em pé, com uma mão, sob a luz do salão.

## Trocar os serviços que vêm prontos

Os atalhos iniciais (Corte, Barba, Sobrancelha…) estão em `src/dominio/padroes.ts`. Eles
só são usados **na primeira vez que o app abre**; depois disso, quem manda é o que está
gravado no aparelho, editável em Ajustes.

Mudar ali só faz diferença para quem instalar o app do zero. Para um salão que não é
barbearia, vale trocar por Escova, Coloração, Manicure e por aí.

## Dois salões, um repositório

Cada salão é uma cópia do repositório com o seu `marca.json`. Não há suporte a gerar vários
apps do mesmo diretório — e é proposital: `appId` e assinatura de backup precisam ser
únicos, e um mecanismo de perfis facilitaria justamente o erro de gerar dois apps com a
mesma identidade.
