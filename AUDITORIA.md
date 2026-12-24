# Auditoria técnica do TopX

Data: 24/12/2026. Ponto de partida: `83aad54` (branch `main`). Correções na branch local `correcoes-auditoria`.

Status: ✅ corrigido · 🟡 aberto, com recomendação · ⚪ aceito como está.

## 1. Mapa do app

| Tela | Arquivo | Papel |
|---|---|---|
| Treinos | `(tabs)/index` | Lista, criar, editar, duplicar, excluir |
| Histórico | `(tabs)/history` | Treinos concluídos; tocar repete |
| Ajustes | `(tabs)/settings` | Sons, vibração, tela acordada, início automático, resetar |
| Editor | `(auth)/editor` | Cria e edita nos dois modos |
| Flexão (Top) | `(auth)/workout` | Timer por linha do tempo (`TimerEngine`) |
| Séries livres | `(auth)/workout-manual` | Sessão conduzida pelo usuário (`seriesSession`) |
| Resumo | `(auth)/summary` | Mostra e grava no histórico |

- **Estado:** treinos em `WorkoutContext`; histórico e configurações em hooks por tela.
- **Persistência:** treinos e histórico em listas JSON no AsyncStorage; configurações no SecureStore. Sem rede, login ou envio de dados.

## 2. Verificações

| Verificação | Antes | Depois |
|---|---|---|
| Lint | 0 erros, 37 avisos (2 erros com o `node_modules` defasado) | 0 erros, 18 avisos |
| Tipos (`tsc`) | 18 erros | 0 |
| Testes | 148 passam; 11 do Detox falham por entrarem no Jest | 220 passam |
| APK release | compila | compila |

O `node_modules` estava defasado em relação ao `package-lock.json` (React Native 0.88.1 em vez de 0.88.2, sem Detox). Foi refeito com `npm ci`.

## 3. Bugs

### Críticos

**B1 ✅ O segundo modo não funcionava.** O motor do timer era criado com funções vazias no lugar dos callbacks. A tela não recebia nenhuma atualização e ficava parada na preparação.

**B2 ✅ A série do segundo modo terminava pelo Top.** O treino passava pela linha do tempo da flexão, então a série acabava sozinha após `reps × top` segundos, mesmo sem o usuário terminar. O modo ganhou uma lógica própria (`seriesSession.ts`), em que só preparação e descanso têm tempo.

**B3 ✅ Treinos podiam ser apagados na abertura.** Três caminhos levavam a isso:
- treinos gravados antes de existirem modos (sem `exerciseType`) eram descartados na leitura, e a lista vazia era trocada pelo treino padrão;
- uma falha de leitura era tratada como lista vazia, e a gravação seguinte apagava tudo (também no histórico);
- um JSON ilegível era sobrescrito sem cópia.

### Altos

**B4 ✅ "Top" aparecia em treinos sem Top.** O preview do editor, os cartões da lista e o resumo sempre escreviam `Top N`. O `top` antigo também ficava salvo no treino.

**B5 ✅ Trocar de modo levava os números do outro.** Séries, reps e descanso da flexão (20×10) passavam para o segundo modo. Agora cada modo tem o próprio rascunho.

**B6 ✅ "Resetar todos os dados" não apagava o histórico**, embora a tela prometesse isso.

**B7 ✅ Histórico desatualizado.** A aba só relia os dados ao puxar a lista. Agora relê ao ganhar foco.

### Médios

**B8 ✅ Duração errada** no preview e no resumo: a preparação era somada em cada série e o descanso contado também após a última. O treino padrão mostrava 20 min em vez de 16 min 20s. Registros antigos do histórico mantêm o valor gravado.

**B9 ✅ A tela apagava no segundo modo** (`useKeepAwake()` sem argumento).

**B10 ✅ Gravações simultâneas se perdiam.** Dois toques rápidos liam a mesma lista. As gravações agora são feitas em fila.

**B11 ✅ Erros silenciosos** ao editar, duplicar, excluir, resetar e gravar no histórico. Agora há aviso na tela. Se a leitura inicial falhasse, a lista ficava carregando para sempre.

**B12 ✅ `ErrorBoundary` existia, mas não era usado.** Agora envolve o app. O botão "Voltar ao início", que não fazia nada, foi retirado.

**B13 ✅ Pequenos:** lista esvaziada pelo usuário voltava com o treino padrão; puxar a lista não atualizava; cópias de cópias passavam do limite de 50 letras e não salvavam mais; repetir um treino já excluído abria e fechava a tela sem explicação; a leitura de tela dizia "sensor de proximidade", que não existe.

### Modo Flexão (segunda rodada)

O motor (`timerEngine`, `computeTimerState`, `timeline`) continua sem alterações.

- **F1 ✅** O ajuste "Manter tela acordada" era ignorado. Agora vale nos dois modos, e só com o treino rodando.
- **F2 ✅** Com "Início automático", pausar a preparação não funcionava: ela recomeçava na hora. O início automático agora acontece uma vez só.
- **F3 ✅** O botão voltar do Android saía do treino sem perguntar. Agora pede confirmação com o treino em andamento, inclusive pausado. Antes de começar, sai direto.
- **F4 ✅** Parar o treino empilhava uma segunda tela inicial. Agora volta à que já estava aberta.
- **F5 🟡** Não há botão para Top 1: o editor oferece de 2 a 5, embora a validação aceite de 1 a 10.
- **F6 ✅** Voltar a partir do resumo reabria a tela do treino concluído, de onde dava para gravar o mesmo treino de novo no histórico. Agora vai para a lista.
- **F7 ✅** Se o treino acabasse com a pergunta "Parar treino" aberta, ela cobria o resumo.

## 4. Ícone e splash

**Causa.** Ícone e splash usavam o mesmo PNG, um quadrado azul-marinho opaco com anel verde, "TOP", "X" e três pontos:
- no ícone adaptativo, o Android só mostra o centro da imagem. O anel era cortado e sobravam "TOP X" e os pontos;
- na splash, o quadrado aparecia inteiro, com o anel, sobre um fundo de outra cor;
- a camada monocromática também era opaca, então o ícone temático do Android 13+ virava um bloco de uma cor só.

Além disso, a primeira versão do projeto (`b13edab`) usava a arte do scanner-inteligente. Um APK daquela época mostra um terceiro ícone.

**Sobre a arte dourada.** Nenhuma imagem dourada existe no projeto nem no histórico do git. Os três pontos existem, em verde. Uma explicação possível, não confirmada, é o ícone temático do Android, que recolore a arte conforme o papel de parede.

**Correção ✅.** Uma marca só (pessoa no alto da flexão), branca com o chão no verde do app, sobre preto. Todos os PNGs saem de `assets/icon.svg`. O gerador anterior não lia o SVG: desenhava o anel por conta própria e gravava `splash-icon.png`, um nome que o app não usa. Os oito `icon-72…512.png`, sem uso, foram removidos.

As imagens que você pode substituir estão na seção "Ícone e splash" do README.

## 5. Segurança e configuração

- **S1 ✅ Permissão de microfone** pedida sem uso. Removida e bloqueada no `app.json`.
- **S2 ✅ `xmldom`**, com falha crítica conhecida e usado só pelo gerador antigo, foi removido. `canvas` passou para as dependências de desenvolvimento.
- **S3 🟡 20 avisos moderados do `npm audit`**, em dependências indiretas do Expo e do React Native. Não usar `npm audit fix --force`; acompanhar as atualizações do SDK.
- **S4 🟡 Cinco pacotes do Expo** uma correção atrás do recomendado (`npx expo install --fix`).
- **S5 🟡 O Docker não funciona:** o `Dockerfile` chama `build:web`, que não existe, e o Android SDK dele é o 34.
- **S6 🟡 `SYSTEM_ALERT_WINDOW` e armazenamento externo** vêm do modelo do Expo e não são usados no release. Podem ir para `blockedPermissions`.
- **S7 ⚪ Assinatura:** o APK local usa a chave de testes pública do modelo. Serve para uso pessoal por USB, não para loja.

## 6. Melhorias

- **M1 ✅** "Criar e começar" só voltava para a lista. Agora abre o treino com a preparação rodando.
- **M2 🟡** Os bipes usam `doNotMix`, que pode pausar a música de outro app. `duckOthers` só baixaria o volume.
- **M4 ✅** Em séries livres, as repetições podem ser digitadas (0 a 999), além de − e +. No editor, séries e reps já podiam ser digitadas e agora vão até 100, o mesmo limite da validação.
- **M5 ✅** O resumo lista as repetições de cada série e a diferença para o planejado. Na flexão, cada série completa vale o plano, porque o ritmo é do timer.
- **M7 ✅** Nos Ajustes, tocar na linha não fazia nada, só na chave. Agora a linha inteira alterna.
- **M6 🟡** O detalhe por série aparece só no resumo; o histórico guarda os totais.
- **M3 🟡** O README citava um arquivo `LICENSE` que não existe; a menção foi retirada. Criar o arquivo se quiser licenciar o projeto.

## 7. Testes

Novos (72):

| Arquivo | Cobre |
|---|---|
| `editorForm` | Troca de modo sem levar valores; Top válido ao voltar; duração |
| `seriesSession` | Fases, pausa, contagem, descanso zero, toque repetido, avisos |
| `dataSafety` | Dados antigos, falha de leitura, JSON ilegível, gravações simultâneas |
| `modeScreens` | Editor, criar e começar, lista, resumo por série e histórico nos dois modos |
| `workoutScreens` | Treino completo de séries livres, digitação de reps, tela acordada, início automático, botão voltar, parada e regressão do Top |
| `settingsScreen` | Alternar um ajuste e resetar os dados |
| `branding` | Arte única, fundo igual e camadas transparentes |

Os defeitos B4 e B5 e a série encerrada pelo tempo foram reintroduzidos de propósito, um a um, e os testes falharam como esperado. O mesmo foi feito com F1 a F4, M1 e M5.

Conferido também no emulador (Android 17), com o APK release: ícone, splash, troca de modo no editor, um treino completo de séries livres até o histórico e a primeira série da flexão. Na segunda rodada: criar e começar, digitação com o teclado aberto, relatório por série, botão voltar, pausa com início automático e tela acordada ligada e desligada. No moto g17 ainda não foi testado.

Lacunas:
- **T1 🟡** O Detox não roda: falta a configuração nativa, e parte dos `testID` usados não existe.
- **T2 🟡** Som e vibração são simulados nos testes; só dá para conferir no aparelho.
