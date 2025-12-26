# CS2 Flip Analyzer

Produkcyjne MVP aplikacji webowej do porównywania cen skinów CS2 między Steam Community Market a CSFloat w celu wykrywania okazji do flipów (arbitrażu).

## Funkcjonalności

- 🔍 **Automatyczne skanowanie** - Cykliczne aktualizacje cen co 10-15 minut
- 💰 **Wykrywanie okazji** - Identyfikacja arbitrażu przy spreadzie ≥8% i wystarczającej płynności
- 📊 **Dashboard** - Interaktywny panel z tabelą okazji, statystykami i filtrowaniem
- 📈 **Historia cen** - Wizualizacja zmian cen w czasie
- 🔔 **System alertów** - Powiadomienia przez Discord webhook lub email
- ⚡ **Cache** - Redis lub pamięć aplikacji dla optymalizacji
- 🛡️ **Rate limiting** - Ochrona przed nadmiernym obciążeniem API

## Architektura

### Backend
- **Node.js** + **Express.js** - Framework HTTP
- **Sequelize** - ORM dla MySQL
- **MySQL** - Baza danych
- **Redis** (opcjonalnie) - Cache
- **node-cron** - Zadania cykliczne

### Frontend
- **React** - Single Page Application
- **React Router** - Routing
- **Recharts** - Wizualizacja danych
- **Axios** - Komunikacja z API

## 🚀 Szybki Start

**Aplikacja automatycznie pobiera skiny z zewnętrznych API!**

```bash
# 1. Uruchom aplikację
npm run dev

# 2. W interfejsie kliknij "Auto-Discover & Scan"
# Lub przez API:
curl -X POST http://localhost:5000/api/opportunities/auto-discover

# 3. Otwórz aplikację
# Frontend: http://localhost:3000
# Backend API: http://localhost:5000
```

**Aplikacja automatycznie:**
- 🔍 Znajduje popularne skiny z Steam i CSFloat
- 💰 Porównuje ceny między rynkami
- 📊 Wykrywa okazje arbitrażowe (spread ≥ 8%)

**Więcej informacji:**
- 🔄 [AUTO_DISCOVERY.md](AUTO_DISCOVERY.md) - Jak działa automatyczne odkrywanie
- 📖 [QUICK_START.md](QUICK_START.md) - Szybki przewodnik testowy
- 🧪 [TESTING.md](TESTING.md) - Kompleksowy przewodnik testowy
- ⚡ [TEST_COMMANDS.md](TEST_COMMANDS.md) - Szybkie komendy

---

## Instalacja

### Wymagania
- Node.js 16+
- MySQL 8.0+
- Redis (opcjonalnie, fallback do pamięci aplikacji)

### Kroki instalacji

1. **Sklonuj repozytorium i zainstaluj zależności:**

```bash
npm run install-all
```

2. **Skonfiguruj bazę danych MySQL:**

Utwórz bazę danych:
```sql
CREATE DATABASE cs2_flip_analyzer;
```

3. **Skonfiguruj zmienne środowiskowe:**

Skopiuj `.env.example` do `.env` i uzupełnij:

```bash
cp .env.example .env
```

Edytuj `.env`:
```env
# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=cs2_flip_analyzer
DB_USER=root
DB_PASSWORD=twoje_haslo

# Redis (opcjonalnie)
REDIS_URL=redis://localhost:6379

# CSFloat API (opcjonalnie)
CSFLOAT_API_KEY=

# Discord Webhook (opcjonalnie)
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...

# Email (opcjonalnie)
EMAIL_ENABLED=false
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=twoj_email@gmail.com
SMTP_PASSWORD=twoje_haslo_aplikacji
EMAIL_FROM=twoj_email@gmail.com
EMAIL_TO=odbiorca@gmail.com

# Alert Thresholds
ALERT_MIN_SPREAD=10
ALERT_MIN_PROFIT=5
```

4. **Utwórz katalog na logi:**

```bash
mkdir logs
```

5. **Uruchom aplikację:**

W trybie deweloperskim (backend + frontend):
```bash
npm run dev
```

Lub osobno:
```bash
# Backend
npm run server

# Frontend (w osobnym terminalu)
npm run client
```

Aplikacja będzie dostępna pod adresem:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## Struktura projektu

```
cs2-flip-analyzer/
├── server/
│   ├── config/          # Konfiguracja (DB, Redis)
│   ├── models/          # Modele Sequelize
│   ├── services/        # Logika biznesowa
│   ├── routes/          # Endpointy API
│   ├── jobs/            # Zadania cron
│   ├── utils/           # Narzędzia pomocnicze
│   └── index.js         # Punkt wejścia
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/  # Komponenty React
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
├── logs/                # Logi aplikacji
├── .env                 # Zmienne środowiskowe
└── package.json
```

## API Endpoints

### Opportunities
- `GET /api/opportunities` - Lista okazji z filtrowaniem
- `GET /api/opportunities/:id` - Szczegóły okazji
- `POST /api/opportunities/scan` - Ręczne skanowanie

### Skins
- `GET /api/skins` - Lista skinów
- `GET /api/skins/:id` - Szczegóły skina z historią cen
- `POST /api/skins` - Utworzenie/aktualizacja skina

### Prices
- `GET /api/prices/skin/:skinId` - Historia cen skina
- `GET /api/prices/latest` - Najnowsze ceny

### Alerts
- `POST /api/alerts/test/discord` - Test webhook Discord

## Konfiguracja alertów

### Discord Webhook

1. Utwórz webhook w kanale Discord:
   - Ustawienia kanału → Integracje → Webhooks → Nowy webhook
2. Skopiuj URL webhooka do `.env`:
   ```
   DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
   ```

### Email

1. Dla Gmail użyj hasła aplikacji:
   - Konto Google → Bezpieczeństwo → Hasła aplikacji
2. Uzupełnij dane SMTP w `.env`

## Logika wykrywania okazji

Aplikacja identyfikuje okazję gdy:
- Spread między cenami po prowizjach ≥ 8%
- Steam ma wystarczającą płynność (≥5 transakcji/24h)
- Ceny są aktualne (pobrane w ciągu ostatnich 15 minut)

**Prowizje:**
- Steam: 15%
- CSFloat: 2%

**Kierunek arbitrażu:**
- `buy_steam_sell_csfloat` - Kup na Steam, sprzedaj na CSFloat
- `buy_csfloat_sell_steam` - Kup na CSFloat, sprzedaj na Steam

## Produkcja

1. **Zbuduj frontend:**
```bash
cd client
npm run build
```

2. **Skonfiguruj serwer produkcyjny:**
- Użyj PM2 lub podobnego do zarządzania procesami
- Skonfiguruj reverse proxy (nginx) dla frontendu
- Użyj migracji Sequelize zamiast `sync()`

3. **Zoptymalizuj:**
- Włącz Redis dla cache
- Skonfiguruj logowanie do plików
- Ustaw odpowiednie limity rate limiting

## Uwagi

- Aplikacja **nie automatyzuje** kupna/sprzedaży
- Aplikacja **nie przechowuje** danych logowania użytkowników
- Ceny mogą się szybko zmieniać - zawsze weryfikuj przed transakcją
- Steam API ma limity rate - aplikacja implementuje opóźnienia

## Licencja

MIT

## Autor

CS2 Flip Analyzer - MVP

