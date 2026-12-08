# DartsApp

Chmurowa aplikacja webowa PWA do prowadzenia rozgrywek i turniejów w darta w czasie rzeczywistym.

Projekt realizowany w ramach pracy licencjackiej (specjalizacja: Programista w chmurze).

## Funkcje

- gry X01, Cricket i Around the Clock z synchronizacją stanu w czasie rzeczywistym
- dołączanie do gry kodem lub kodem QR
- statystyki graczy i historia gier
- kluby, ligi, turnieje i rankingi
- subskrypcje (freemium + abonament klubu)
- panel administratora
- instalacja jako PWA z trybem offline

## Technologie

| Obszar | Technologie |
| --- | --- |
| Front-end | React, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand, Service Worker |
| Back-end | Node.js, Express, TypeScript, Socket.IO, Zod |
| Baza danych i cache | MongoDB (Mongoose), Redis |
| Uwierzytelnianie i płatności | JWT, Argon2, OAuth 2.0 (Google), Stripe |
| Testy | Vitest, Playwright |
| Wdrożenie | Docker, GitHub Actions, własny serwer Linux, Amazon S3, Cloudflare |

## Struktura

Monorepo: `apps/web`, `apps/api`, `packages/shared` (w przygotowaniu).
