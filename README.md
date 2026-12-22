# DartsApp

Chmurowa aplikacja webowa PWA do prowadzenia rozgrywek i turniejów w darta w czasie rzeczywistym.

Projekt realizowany w ramach pracy licencjackiej (specjalizacja: Programista w chmurze).

Adres produkcyjny: [darts.oldziej.pl](https://darts.oldziej.pl)

## Funkcje

- gry X01, Cricket i Around the Clock z synchronizacją stanu w czasie rzeczywistym
- dołączanie do gry kodem lub kodem QR
- statystyki graczy i historia gier
- kluby, ligi, turnieje i rankingi
- subskrypcje (freemium + abonament klubu)
- panel administratora
- instalacja jako PWA z trybem offline

## Technologie

| Obszar                       | Technologie                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------------- |
| Front-end                    | React, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand, Service Worker                    |
| Back-end                     | Node.js, Express, TypeScript, Socket.IO, Zod                                                      |
| Baza danych i cache          | MongoDB (Mongoose), Redis                                                                         |
| Uwierzytelnianie i płatności | JWT, Argon2, OAuth 2.0 (Google), Stripe                                                           |
| Testy                        | Vitest, Playwright                                                                                |
| Wdrożenie                    | Docker, GitHub Actions, własny serwer Linux, Cloudflare Tunnel (cloudflared), Amazon S3 (backupy) |
| Sieć i bezpieczeństwo        | Cloudflare: DNS, CDN, WAF, ochrona DDoS                                                           |

## Struktura

Monorepo oparte na pnpm workspaces:

| Pakiet            | Opis                                          |
| ----------------- | --------------------------------------------- |
| `apps/web`        | front-end (React, Vite)                       |
| `apps/api`        | back-end (Express, Socket.IO)                 |
| `packages/shared` | kod wspólny: typy, schematy, silnik reguł gry |

## Uruchomienie

Wymagany Node.js 22.18+ i pnpm (przez Corepack: `corepack enable`).

Gra na wielu urządzeniach wymaga Redis 7 (na Windows np. Memurai). Domyślny adres to `redis://localhost:6379/1`, inny ustawia zmienna `REDIS_URL`. Testy API używają `redis://localhost:6379/2` (`TEST_REDIS_URL`).

`pnpm dev` uruchamia też lokalne MongoDB na porcie 27017 z danymi w `apps/api/.data`; program bazy jest pobierany przy pierwszym uruchomieniu. Żeby użyć własnego serwera, skopiuj `apps/api/.env.example` do `apps/api/.env` i ustaw `MONGO_URL`; lokalna baza wtedy się nie uruchamia. Testy zawsze używają osobnej, tymczasowej bazy. Bez `SMTP_URL` wiadomości z linkami (potwierdzenie adresu, reset hasła) są wypisywane w konsoli API.

Na produkcji (`NODE_ENV=production`) wymagane są: `MONGO_URL`, `REDIS_URL`, `JWT_SECRET` (długi losowy ciąg), `APP_URL` (adres strony w linkach), `SMTP_URL` i `MAIL_FROM`. Za proxy trzeba ustawić `TRUSTED_PROXIES` na liczbę serwerów pośrednich, inaczej limity prób widzą wszystkich pod jednym adresem IP.

```bash
pnpm install
pnpm dev
```

Przy commicie hook pre-commit (husky + lint-staged) uruchamia ESLint i Prettier na zmienionych plikach.

| Skrypt                              | Działanie                                                   |
| ----------------------------------- | ----------------------------------------------------------- |
| `pnpm dev`                          | front-end i API równolegle w trybie deweloperskim           |
| `pnpm dev:lan`                      | jak `dev`, dostępne też dla telefonu i TV w tej samej sieci |
| `pnpm build`                        | build wszystkich pakietów                                   |
| `pnpm typecheck`                    | sprawdzenie typów we wszystkich pakietach                   |
| `pnpm test` / `pnpm test:watch`     | testy Vitest we wszystkich pakietach                        |
| `pnpm lint` / `pnpm lint:fix`       | ESLint (reguły z typami TypeScript, hooki Reacta)           |
| `pnpm format` / `pnpm format:check` | formatowanie Prettierem                                     |
