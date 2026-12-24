# TopX - Flexões no Top e séries livres

Aplicativo React Native/Expo com dois modos de treino: flexão no estilo "Top" (uma repetição a cada intervalo) e séries livres (barra, abdominal, agachamento…).

## 🎯 Sobre

### Flexão (Top)

O "Top" define o intervalo entre repetições: a cada bip, você faz **uma flexão** e permanece na posição (prancha alta) até o próximo bip.

**Exemplos:**
- **Top 2**: Bip a cada 2 segundos → faz 1 flexão, fica em prancha alta ~1s, próximo bip
- **Top 5**: Bip a cada 5 segundos → faz 1 flexão, fica em prancha alta ~4s, próximo bip
- **Top 10**: Intervalo maior, mais tempo em isometria

> O foco não é "fazer a flexão devagar" (embora possa), mas sim **manter a tensão** na posição de flexão entre os bipes. O treino alterna trabalho (flexão + isometria) e descanso entre séries.

### Séries livres

Para exercícios sem ritmo fixo. Só a preparação e o descanso têm cronômetro: a série dura o quanto você precisar e termina ao tocar em **Concluir série**. Contar as repetições é opcional: use − e +, ou toque no número para digitar (até 999). Sem contar, vale a meta. O resumo mostra o tempo real e as reps de cada série, com a diferença para o planejado.

Cada modo guarda os próprios números no editor: alternar entre eles não mistura valores.

## ✨ Funcionalidades

- **Timer preciso** - Engine baseada em timestamps absolutos (sem drift)
- **Fases do treino**: Preparação → Trabalho → Descanso → Próxima série → Completo
- **Feedback sonoro** - Bipes distintos para cada fase (prep, rep, fim de série, descanso, completo)
- **Feedback háptico** - Vibração leve nos bipes, média nas transições
- **Manter tela acordada** - Durante o treino ativo
- **Criar e começar** - Salva o treino novo e já inicia a preparação
- **Auto-início** - Opção para começar automaticamente ao entrar na tela
- **Relatório por série** - Repetições feitas em cada série ao final do treino
- **Saída protegida** - O botão voltar do Android pede confirmação durante o treino
- **Pular descanso** - Avança direto para a próxima série
- **Histórico** - Salva treinos concluídos com data e duração
- **Editor de treinos** - Crie treinos personalizados (séries, reps, top, descanso, preparação)
- **Tema escuro** - Design limpo e focado

## 🛠 Stack Técnica

| Tecnologia | Versão |
|------------|--------|
| Expo SDK | 58 |
| Expo Router | 58 |
| React Native | 0.88 |
| React | 19 |
| TypeScript | Strict mode |
| Áudio | expo-audio (SDK 58+) |
| Haptics | expo-haptics |
| Keep Awake | expo-keep-awake |
| Storage | @react-native-async-storage/async-storage + expo-secure-store |
| Testes | Jest + React Native Testing Library |

## 📦 Instalação

```bash
# Clonar e instalar dependências
git clone <repo-url>
cd topx
npm install

# Iniciar servidor de desenvolvimento
npx expo start
```

### Opções de execução

| Comando | Descrição |
|---------|-----------|
| `npx expo start` | Inicia Metro bundler (QR code para Expo Go) |
| `npx expo start --tunnel` | Tunnel ngrok para acesso externo |
| `npx expo start --android` | Abre no emulador Android |
| `npx expo start --ios` | Abre no simulador iOS |
| `npx expo start --web` | Abre no navegador |

## 🏗 Build para Dispositivo

### EAS Build (Recomendado)

```bash
# Instalar EAS CLI
npm install -g eas-cli

# Login no Expo
eas login

# Configurar projeto (primeira vez)
eas build:configure

# Build para Android (APK para instalar direto no celular)
eas build --platform android --profile preview

# Build para iOS
eas build --platform ios --profile preview

# Build de produção (App Store / Play Store)
eas build --platform all --profile production
```

### Build Local (Android)

```bash
# JDK 17 e ANDROID_HOME configurados
npx expo prebuild -p android --clean --no-install
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a   # no PowerShell: .\gradlew.bat

# APK: android/app/build/outputs/apk/release/app-release.apk
```

Esse APK já leva o JavaScript e roda sem o Metro. Ele é assinado com a chave de testes do modelo do Expo: serve para instalar por USB, não para publicar. Um APK do EAS tem outra assinatura, então é preciso desinstalar um para instalar o outro (o que apaga treinos e histórico).

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

## 🧪 Testes

```bash
# Rodar todos os testes
npm test

# Testes com coverage
npm test -- --coverage

# Testes em watch mode
npm test -- --watch
```

## 🔍 Verificações

```bash
# TypeScript type check
npm run typecheck

# Expo doctor (dependências, configuração)
npx expo-doctor

# Lint
npm run lint
```

Os testes em `e2e/` (Detox) não rodam hoje: falta a configuração nativa do Detox.

## 🎨 Ícone e splash

Tudo sai de um desenho só, `assets/icon.svg`. Para mudar a arte, edite o SVG e rode `npm run generate-assets`.

Para usar uma arte rasterizada final, substitua os PNGs mantendo nome e tamanho (e não rode mais o gerador, que os sobrescreve):

| Arquivo em `assets/` | Tamanho | Onde aparece | Cuidados |
|---|---|---|---|
| `adaptive-icon.png` | 1024×1024 | Ícone no Android | Fundo transparente; desenho dentro do círculo central de 61% |
| `monochrome-icon.png` | 1024×1024 | Ícone temático do Android 13+ | Só branco sobre transparente; mesma margem |
| `splash-logo.png` | 1024×1024 | Tela de abertura | Fundo transparente; o Android 12+ recorta em círculo |
| `icon.png` | 1024×1024 | iOS e uso geral | Fundo preto, sem transparência |
| `favicon.png` | 48×48 | Web | — |

O fundo (`#000000`) fica no `app.json`, em `adaptiveIcon.backgroundColor` e no plugin `expo-splash-screen`. Os arquivos em `android/app/src/main/res` são gerados a partir desses: depois de trocar uma imagem, rode `expo prebuild --clean` e refaça o APK.

## 📁 Estrutura do Projeto

```
topx/
├── src/
│   ├── app/                    # Expo Router (file-based routing)
│   │   ├── (auth)/            # Rotas que requerem treino selecionado
│   │   │   ├── workout.tsx    # Treino de flexão (Top)
│   │   │   ├── workout-manual.tsx # Treino de séries livres
│   │   │   ├── summary.tsx    # Resumo pós-treino
│   │   │   └── editor.tsx     # Editor de treino
│   │   ├── (tabs)/            # Abas principais
│   │   │   ├── index.tsx      # Lista de treinos
│   │   │   ├── history.tsx    # Histórico
│   │   │   └── settings.tsx   # Configurações
│   │   └── _layout.tsx        # Layout raiz
│   ├── components/            # Componentes reutilizáveis
│   │   ├── Button.tsx
│   │   ├── ConfirmModal.tsx
│   │   ├── ErrorBoundary.tsx
│   │   ├── Input.tsx          # NumberInput com +/- e validação
│   │   └── Loading.tsx
│   ├── constants/             # Constantes centralizadas
│   │   ├── modes.ts           # Nomes e textos dos dois modos
│   │   ├── settings.ts        # STORAGE_KEYS, SETTINGS_DEFAULTS
│   │   └── theme.ts           # Cores, espaçamento, PhaseConfig
│   ├── context/               # React Context
│   │   └── WorkoutContext.tsx # Estado global de treinos
│   ├── hooks/                 # Custom hooks
│   │   ├── useHistory.ts
│   │   ├── useKeepAwake.ts
│   │   ├── useSeriesSession.ts # Sessão de séries livres
│   │   ├── useSettings.ts     # SecureStore + AsyncStorage fallback
│   │   └── useTimer.ts        # Wrapper do TimerEngine
│   ├── types/                 # TypeScript types
│   │   ├── timeline.ts        # Timeline, Events, TimerState
│   │   └── workout.ts         # Workout, validação, generateWorkoutId
│   └── utils/                 # Lógica pura (testável)
│       ├── audio.ts           # SoundManager (expo-audio, lazy load)
│       ├── computeTimerState.ts  # Estado do timer (unificado)
│       ├── editorForm.ts      # Formulário do editor, um rascunho por modo
│       ├── format.ts          # formatTime, formatDuration, resumo do treino
│       ├── historyStorage.ts  # Persistência de histórico
│       ├── jsonStore.ts       # Leitura/gravação segura de listas
│       ├── seriesSession.ts   # Regras das séries livres
│       ├── storage.ts         # Persistência de treinos
│       └── timerEngine.ts     # Engine baseada em timestamps absolutos
├── __tests__/                 # Testes unitários, de integração e de tela
├── test-utils/                # Apoio aos testes de tela
├── assets/                    # Ícones, splash, favicon
├── app.json                   # Configuração Expo
├── package.json
├── tsconfig.json
└── jest.config.js
```

## ⏱ Como o Timer Funciona (modo Flexão)

### Timeline Baseada em Timestamps Absolutos

O `TimerEngine` não usa `setInterval` acumulativo. Em vez disso:

1. **Gera timeline** - `generateTimeline(workout)` cria array de eventos com timestamps absolutos (ms desde início)
2. **Loop via `requestAnimationFrame`** - A cada frame calcula `elapsed = performance.now() - startTime`
3. **Verifica eventos** - Toca todos os bipes cujo `timestamp <= elapsed + tolerância` e que ainda não tocaram
4. **Emite estado** - `computeTimerState(timeline, elapsed, isPaused)` calcula fase, série, rep, progresso

### Eventos da Timeline

| Evento | Descrição | Som | Haptic |
|--------|-----------|-----|--------|
| `prep_beep` | Contagem regressiva preparação (últimos 3s) | `prep` (1000Hz) | Light |
| `set_start_beep` | Início da série (1ª rep) | `rep` (1300Hz) | Light |
| `rep_beep` | Cada repetição subsequente | `rep` (1300Hz) | Light |
| `set_end_beep` | Bipe extra fim de série | `setEndBeep` (1600Hz) | - |
| `set_end` | Fim oficial da série | `setEnd` (800Hz) | Medium |
| `rest_beep` | Início do descanso | `rest` (500Hz) | Light |
| `workout_complete` | Treino finalizado | `complete` (1000Hz) | Medium |

### Vantagens da Abordagem

- **Zero drift** - Timestamps absolutos não acumulam erro
- **Pause/Resume preciso** - Congela `pausedTime`, retoma exato
- **SkipRest instantâneo** - Ajusta `startTime` para pular ao próximo `set_start`
- **Catch-up robusto** - Se frame atrasar, toca bipes pendidos em lote
- **Testável** - Lógica pura em `computeTimerState` (sem React, sem timers)

## ⚙️ Configurações

Todas as settings usam `SecureStore` com fallback para `AsyncStorage`:

| Chave | Padrão | Descrição |
|-------|--------|-----------|
| `haptics` | `true` | Feedback de vibração |
| `sounds` | `true` | Bipes sonoros |
| `keepAwake` | `true` | Manter tela ligada durante treino |
| `autoStart` | `false` | Iniciar timer automaticamente ao abrir treino |

## 🎨 Theme / PhaseConfig

As cores, os rótulos e os ícones de cada fase ficam em `PhaseConfig`, em `src/constants/theme.ts`.

## 📝 Validação de Treino

| Campo | Regras |
|-------|--------|
| `name` | Obrigatório, máx 50 caracteres |
| `sets` | 1-100 |
| `repsPerSet` | 1-100 |
| `top` | 1-10 segundos (só no modo Flexão) |
| `restSeconds` | 0-300 segundos |
| `prepSeconds` | 0-60 segundos |

Duas funções de validação (usam lógica compartilhada):
- `validateWorkoutInput()` → `string[]` (para exibição em lista)
- `validateWorkout()` → `Partial<Record<keyof Workout, string>>` (para formulários)

## 🔊 Sistema de Áudio

- **expo-audio (SDK 58+)** - API moderna, substitui expo-av
- **Geração programática** - WAV base64 em memória (sem arquivos externos)
- **Lazy load** - Players criados na primeira reprodução (`getOrCreatePlayer`)
- **Configuração centralizada** - `SOUND_CONFIG` com frequência, duração, amplitude

## 📱 Build e Distribuição

### Preview (Instalação direta no celular)

```bash
eas build --platform android --profile preview
# Gera .apk - instale via "Instalar apps desconhecidos" no Android
```

### Produção (Play Store / App Store)

```bash
eas build --platform all --profile production
# Gera .aab (Android) e .ipa (iOS) para submissão às lojas
```

## 🤝 Contribuindo

1. Fork o projeto
2. Crie branch: `git checkout -b feature/nova-funcionalidade`
3. Commit: `git commit -m 'feat: descrição da feature'`
4. Push: `git push origin feature/nova-funcionalidade`
5. Abra Pull Request

---

**Desenvolvido usando** Expo SDK 58 + React Native 0.88 + TypeScript
