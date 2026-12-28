# AllInOne Angular 22 Voice Mode implementation notes

## Included in this update

- Angular 22 standalone voice assistant component using TypeScript, Angular Signals and FormsModule.
- Mode selection on each fresh application load.
- English (India), Telugu and Hindi guided conversation prompts.
- Browser speech recognition configured with the selected locale.
- Browser text-to-speech selects an installed matching locale voice; it does not deliberately fall back to English when a Telugu/Hindi voice is missing.
- User voice and typed answers are both appended to the visible conversation.
- Guided Post Work and Find Work question flows.
- Review screen with explicit confirmation before the current demo job-post action.
- Session draft persistence in sessionStorage and a Resume session option.
- Switching to the existing Normal Mode post form or jobs page while retaining the voice session snapshot.
- Login/register navigation preserves the selected language and session snapshot, and resumes the voice flow after the existing demo authentication succeeds.

## Existing application limitations found during inspection

The repository does not contain a Spring Boot API client, backend endpoint configuration, or a remote persistence implementation. Its current authentication (`features/market/auth.ts`) is explicitly demo-only and stores accounts in browser LocalStorage. Job records (`features/market/store.ts`) are also stored in browser LocalStorage. Therefore this Angular update cannot truthfully provide multi-user server-side job posting or a real backend job search. The voice workflow currently uses those existing demo data functions rather than inventing API URLs.

The existing signup/login flow uses a demo OTP (`123456`) and does not send SMS. Production authentication, protected API calls, server-side validation, idempotency and actual multi-user persistence require backend services.

## Browser speech limitations

SpeechRecognition is not consistently supported across browsers. SpeechSynthesis voices depend on the operating system/browser voice packs. If a matching Telugu or Hindi voice is not installed, the UI keeps the selected language text and shows a localized limitation message instead of intentionally speaking English. For consistent natural speech across devices, integrate a server-side TTS provider later; keep provider credentials on the server.
