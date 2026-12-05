# TopX - Treino de Flexão no Top

Aplicativo React Native/Expo para treinos de flexão no estilo "Top" (uma repetição a cada intervalo).

## 🎯 Sobre

O TopX é um timer especializado para treinos de flexão no método "Top". O "Top" define o intervalo entre repetições: a cada bip, você faz **uma flexão** e permanece na posição (prancha alta) até o próximo bip.

**Exemplos:**
- **Top 2**: Bip a cada 2 segundos → faz 1 flexão, fica em prancha alta ~1s, próximo bip
- **Top 5**: Bip a cada 5 segundos → faz 1 flexão, fica em prancha alta ~4s, próximo bip
- **Top 10**: Intervalo maior, mais tempo em isometria

> O foco não é "fazer a flexão devagar" (embora possa), mas sim **manter a tensão** na posição de flexão entre os bipes. O treino alterna trabalho (flexão + isometria) e descanso entre séries.

## ✨ Funcionalidades

- **Timer preciso** - Engine baseada em timestamps absolutos (sem drift)
- **Fases do treino**: Preparação → Trabalho → Descanso → Próxima série → Completo
- **Feedback sonoro** - Bipes distintos para cada fase (prep, rep, fim de série, descanso, completo)
- **Feedback háptico** - Vibração leve nos bipes, média nas transições
- **Manter tela acordada** - Durante o treino ativo
- **Auto-início** - Opção para começar automaticamente ao entrar na tela
- **Pular descanso** - Avança direto para a próxima série
- **Histórico** - Salva treinos concluídos com data e duração
- **Editor de treinos** - Crie treinos personalizados (séries, reps, top, descanso, preparação)
- **Tema escuro** - Design limpo e focado

## 🛠 Stack Técnica

| Tecnologia | Versão |
|------------|--------|
| Expo SDK | 58 |
| Expo Router | v3 |
| React Native | 0.76 |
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
# Gerar APK debug localmente
npx expo run:android --variant debug

# APK fica em: android/app/build/outputs/apk/debug/app-debug.apk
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
npx tsc --noEmit

# Expo doctor (dependências, configuração)
npx expo-doctor

# Lint
npx eslint src/
```

## 📁 Estrutura do Projeto

```
topx/
├── src/
│   ├── app/                    # Expo Router (file-based routing)
│   │   ├── (auth)/            # Rotas que requerem treino selecionado
│   │   │   ├── workout.tsx    # Tela do timer ativo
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
│   │   ├── settings.ts        # STORAGE_KEYS, SETTINGS_DEFAULTS
│   │   └── theme.ts           # Cores, espaçamento, PhaseConfig
│   ├── context/               # React Context
│   │   └── WorkoutContext.tsx # Estado global de treinos
│   ├── hooks/                 # Custom hooks
│   │   ├── useHistory.ts
│   │   ├── useKeepAwake.ts
│   │   ├── useSettings.ts     # SecureStore + AsyncStorage fallback
│   │   └── useTimer.ts        # Wrapper do TimerEngine
│   ├── types/                 # TypeScript types
│   │   ├── timeline.ts        # Timeline, Events, TimerState
│   │   └── workout.ts         # Workout, validação, generateWorkoutId
│   └── utils/                 # Lógica pura (testável)
│       ├── audio.ts           # SoundManager (expo-audio, lazy load)
│       ├── computeTimerState.ts  # Estado do timer (unificado)
│       ├── format.ts          # formatTime, formatDuration
│       ├── historyStorage.ts  # Persistência de histórico
│       ├── storage.ts         # Persistência de treinos
│       └── timerEngine.ts     # Engine baseada em timestamps absolutos
├── __tests__/                 # Testes unitários e integração
├── assets/                    # Ícones, splash, favicon
├── app.json                   # Configuração Expo
├── package.json
├── tsconfig.json
└── jest.config.js
```

## ⏱ Como o Timer Funciona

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

```typescript
PhaseConfig = {
  preparing: { label: 'Preparação', color: '#4ECDC4', icon: 'timer-outline', emoji: '⏱' },
  working:   { label: 'Flexão',     color: '#00D4AA', icon: 'flash-outline', emoji: '💪' },
  resting:   { label: 'Descanso',   color: '#3B82F6', icon: 'moon-outline',  emoji: '😴' },
  completed: { label: 'Completo',   color: '#8B5CF6', icon: 'checkmark-circle', emoji: '🏆' },
}
```

## 📝 Validação de Treino

| Campo | Regras |
|-------|--------|
| `name` | Obrigatório, máx 50 caracteres |
| `sets` | 1-100 |
| `repsPerSet` | 1-100 |
| `top` | 1-10 segundos |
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

### Variáveis de Ambiente (EAS)

```bash
# Definir secrets se necessário
eas secret:create --name EXPO_PUBLIC_API_URL --value "https://api.exemplo.com"
```

## 🤝 Contribuindo

1. Fork o projeto
2. Crie branch: `git checkout -b feature/nova-funcionalidade`
3. Commit: `git commit -m 'feat: descrição da feature'`
4. Push: `git push origin feature/nova-funcionalidade`
5. Abra Pull Request

## 📄 Licença

MIT License - veja [LICENSE](LICENSE) para detalhes.

---

**Desenvolvido usando** Expo SDK 58 + React Native 0.76 + TypeScript