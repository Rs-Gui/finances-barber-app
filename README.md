# Caixa de Salão

App Android para registrar ganhos e gastos de um salão e ver relatórios por dia, semana,
mês ou período livre. **Sem login, sem servidor, sem internet:** os dados ficam no
aparelho.

A meta que governa cada decisão é a velocidade de lançamento: **abrir e registrar uma
entrada em dois toques**, com o celular numa mão só, em pé, atrás da cadeira. Qualquer
campo a mais precisa se pagar.

## O que ele faz

- **Lançar em dois toques** — toque no serviço, escolha a forma de pagamento. Pronto.
  O valor pode ser ajustado antes de confirmar, e a descrição é sempre opcional.
- **Lançar em data passada** — para o esquecimento do dia anterior. Só para trás.
- **Relatórios** por dia, semana, mês ou intervalo escolhido no calendário.
- **Gráficos** — rosca de composição, barras ranqueadas ou linha do dia, um por vez.
- **Filtrar tocando** num serviço ou forma de pagamento; os filtros se acumulam e os
  totais acompanham.
- **Contagem de atendimentos** e ticket médio, além dos valores.
- **Backup em três camadas**, incluindo restauração.
- **Atalhos editáveis** — nome, valor e ordem dos serviços.

## Personalizar

Nome, ícone, cores e identificador saem de um arquivo só, o `marca.json`. Veja
**[docs/personalizacao.md](docs/personalizacao.md)**.

## Rodar

```bash
npm install
npm run dev        # abre no navegador
npm test           # 118 testes de domínio, estado e fumaça das telas
```

## Gerar o APK

Precisa de **JDK 21** (os plugins do Capacitor 7 exigem toolchain 21) e do **Android SDK**
com `platforms;android-35` e `build-tools;35.0.0`. Não precisa do Android Studio: as
command-line tools bastam.

```bash
npm run marca                                              # ícone e splash
npx cap add android                                        # só na primeira vez
npx @capacitor/assets generate --android --assetPath recursos
node scripts/comprimir-splash.mjs                          # PNG indexado, ~4× menor
npm run android:apk
```

O APK sai em `android/app/build/outputs/apk/debug/app-debug.apk`.

> **A chave de assinatura importa.** O APK de depuração é assinado com a chave da máquina
> que o gerou (`~/.android/debug.keystore`). Enquanto os APKs saírem da mesma máquina,
> atualizações instalam por cima e preservam os lançamentos. Perdendo a chave, o Android
> recusa a atualização e instalar exigiria desinstalar antes — o que apaga os dados.
> Guarde uma cópia, ou gere uma chave de release própria.

## Backup

Três ameaças diferentes, três defesas:

1. **Cópia automática** — depois de cada lançamento, uma cópia vai para a pasta pública de
   Documentos. Fica fora do sandbox do app, então **sobrevive a desinstalar e a limpar os
   dados**. É silenciosa: se falhar, o lançamento continua salvo.
2. **Envio** — `Ajustes → Enviar backup` abre o compartilhamento do Android. É a **única**
   proteção contra restauração de fábrica ou perda do aparelho. Passados 7 dias sem enviar,
   a tela inicial avisa.
3. **Restauração** — `Ajustes → Restaurar backup`. **Substitui** tudo, e a confirmação
   mostra quantos lançamentos vieram no arquivo.

Cada backup é uma foto completa: o último sozinho restaura tudo. Como o nome do arquivo
leva a data, os envios não se sobrescrevem — deixar os antigos guardados protege contra o
erro que só aparece semanas depois.

O `Exportar CSV`, à parte, serve para abrir no Excel. Ele perde informação no caminho de
volta e **não** substitui o backup.

## Como o código está organizado

| Pasta | O que tem |
|---|---|
| `src/dominio/` | Dinheiro em centavos, períodos, agregação, séries. Não conhece React nem Capacitor. |
| `src/dados/` | Persistência (nativa e em memória), CSV e backup. |
| `src/estado/` | Store: único ponto que grava no aparelho. |
| `src/componentes/`, `src/telas/` | Interface e gráficos em SVG. |
| `docs/` | Design, plano de implementação e personalização. |

Duas regras que o código segue e vale conhecer antes de mexer:

**Dinheiro é sempre inteiro em centavos.** Ponto flutuante acumula erro de centavo nas
somas do mês.

**O app nunca diz que salvou sem ter salvado.** Falha de gravação aparece na tela; a falha
da cópia de segurança, não, porque ela é secundária e o alarme faria o dono achar que
perdeu o lançamento.

## Licença

MIT.
