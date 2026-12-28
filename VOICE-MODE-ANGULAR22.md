# AllInOne Voice Mode (Angular 22)

## Implemented flow
1. The app opens with Voice Mode / Normal Mode selection.
2. Voice Mode opens a guided assistant panel. The user selects English, Telugu, or Hindi before starting.
3. The selected language is locked for the active session so assistant prompts and labels do not switch language mid-session.
4. Each assistant prompt is rendered in the conversation and spoken using the selected locale. The recognized user answer is also rendered in the conversation.
5. The user can repeat a prompt, go back, type an answer if speech recognition is unavailable, or switch to Normal Mode.
6. Switching to Normal Mode saves the partial job draft and conversation in sessionStorage, then opens the existing Angular job form with collected values prefilled.
7. Before a voice-created job is posted, the assistant shows a review summary. The user must press Submit Job to publish it.

## Browser requirements
- Use a current Chrome or Edge browser for Web Speech API support.
- Run on localhost or HTTPS and grant microphone permission.
- Speech recognition and available Telugu/Hindi speech voices depend on the browser and operating system. The app requests `te-IN` / `hi-IN` and selects a matching installed voice where available; it cannot install missing system voices.
- For a consistent production voice across devices, connect a server-side text-to-speech provider later.

## Run
```bash
npm install
npm start
```

Angular 22.3 requires a supported Node.js version. Use Node.js 22.22.3 or later in the 22.x line (or a supported newer LTS release).
