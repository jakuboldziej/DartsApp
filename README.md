# DartsApp

Chmurowa aplikacja webowa PWA do prowadzenia rozgrywek i turniejów w darta w czasie rzeczywistym.

Projekt realizowany w ramach pracy licencjackiej (specjalizacja: Programista w chmurze).

Adres produkcyjny: [darts.oldziej.pl](https://darts.oldziej.pl)

## Funkcje

- gry X01, Cricket i Around the Clock z synchronizacją stanu w czasie rzeczywistym
- dołączanie do gry kodem lub kodem QR
- widok na telewizor (`/tv`), łączony z grą przez zeskanowanie kodu QR telefonem
- tryb widza: podgląd wyniku na żywo; rzuty wpisują tylko osoby w grze albo ten, komu na to pozwolą
- statystyki graczy i historia gier
- kluby, ligi, turnieje i rankingi
- subskrypcje (freemium + abonament klubu)
- panel administratora
- instalacja jako PWA z trybem offline

## Technologie

| Obszar                       | Technologie                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------------- |
| Front-end                    | React, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, Zustand, Service Worker         |
| Back-end                     | Node.js, Express, TypeScript, Socket.IO, Zod, pino                                                |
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

Ustawienia są w głównym folderze, a plik wybiera polecenie:

| Plik               | Używany przez                                  |
| ------------------ | ---------------------------------------------- |
| `.env.development` | `pnpm dev`, `pnpm dev:lan`                     |
| `.env.production`  | `docker compose up`, `pnpm start` w `apps/api` |

Oba pliki są poza repozytorium, a wzory mają końcówkę `.example`.

Gra na wielu urządzeniach wymaga Redis 7 (na Windows np. Memurai). Domyślny adres to `redis://localhost:6379/1`, inny ustawia zmienna `REDIS_URL`. Testy API używają `redis://localhost:6379/2` (`TEST_REDIS_URL`).

`pnpm dev` uruchamia też lokalne MongoDB na porcie 27017 z danymi w `apps/api/.data`; program bazy jest pobierany przy pierwszym uruchomieniu. Żeby użyć własnego serwera, skopiuj `.env.development.example` do `.env.development` i ustaw `MONGO_URL`; lokalna baza wtedy się nie uruchamia. Do pracy nad kodem służy baza `dartsapp_dev` z osobnym użytkownikiem, który nie ma dostępu do produkcyjnej `dartsapp`. Testy zawsze używają osobnej, tymczasowej bazy. Bez `SMTP_URL` wiadomości z linkami (potwierdzenie adresu, reset hasła) są wypisywane w konsoli API.

Na produkcji (`NODE_ENV=production`) wymagane są: `MONGO_URL`, `REDIS_URL`, `JWT_SECRET` (długi losowy ciąg), `APP_URL` (adres strony w linkach). Do wysyłania wiadomości potrzebne są `SMTP_URL` i `MAIL_FROM`; bez nich linki, także do resetu hasła, trafiają do logów serwera. Za proxy trzeba ustawić `TRUSTED_PROXIES` na liczbę serwerów pośrednich, inaczej limity prób widzą wszystkich pod jednym adresem IP.

```bash
pnpm install
pnpm dev
```

## Docker

Jeden kontener podaje stronę, API i WebSocket, drugi to Redis dostępny tylko dla aplikacji. MongoDB działa osobno.

```bash
cp .env.production.example .env.production
docker compose up -d --build
```

W `.env.production` trzeba uzupełnić `MONGO_URL` (hasło w apostrofach) i `JWT_SECRET` (np. `openssl rand -hex 32`). Aplikacja działa na porcie 3080 (inny: `HOST_PORT=8080 docker compose up -d`), a `/health` pokazuje, czy serwer odpowiada. Tunel lub proxy powinny kierować na ten port cały ruch, razem z WebSocketem. `TRUSTED_PROXIES=1` oznacza jednego pośrednika, np. Cloudflare Tunnel.

Logowanie działa tylko przez HTTPS albo pod adresem `localhost`, bo ciasteczka sesji mają flagę `Secure`.

### Automatyczne wdrażanie

Po wypchnięciu zmian na `main` GitHub Actions uruchamia testy, buduje obraz i publikuje go w GitHub Container Registry. Serwer sam sprawdza, czy jest nowa wersja, więc nie trzeba otwierać portów ani podawać GitHubowi haseł. Na serwerze wystarczy wpis w `crontab -e`:

```cron
*/2 * * * * sh $HOME/programming/DartsApp/deploy.sh 2>&1 | logger -t dartsapp
```

Błędy wdrożenia pokazuje `journalctl -t dartsapp`. Ręczna aktualizacja z własnym buildem: `git pull` i `docker compose up -d --build`.

## Panel administratora

Panel jest pod adresem `/admin` i widzą go tylko konta z rolą administratora. Pokazuje użytkowników (wyszukiwanie, blokada, zmiana adresu e-mail, link do ustawienia hasła, usunięcie konta), trwające i zakończone gry (z przeliczaniem wyników z zapisanych rzutów) oraz zgłoszenia wysłane ze strony „Konto”. Rolę nadaje się w bazie, w `mongosh`:

```js
db.users.updateOne({ email: 'adres@example.com' }, { $set: { role: 'admin' } });
```

Konta administratorów nie można zablokować, zmienić ani usunąć w panelu. Najpierw trzeba odebrać mu rolę: `{ $unset: { role: '' } }`.

## Logi

API zapisuje logi w JSON (pino), lokalnie w czytelnej postaci. Każde żądanie ma `requestId`, zwracany też w nagłówku `X-Request-Id`. Poziom ustawia `LOG_LEVEL`: domyślnie `debug` lokalnie i `info` na produkcji, `debug` pokazuje też wiadomości pokojów. Logi nie zawierają haseł, ciasteczek, treści żądań ani adresów IP graczy. Podgląd: `docker compose logs -f app`.

## Praca z kodem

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
