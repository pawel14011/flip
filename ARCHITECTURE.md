# Architektura Aplikacji - CS2 Flip Analyzer

## Przegląd systemu

Aplikacja składa się z dwóch głównych komponentów:
1. **Backend** (Node.js/Express) - API, logika biznesowa, integracje
2. **Frontend** (React) - Interfejs użytkownika

## Architektura Backend

### Struktura katalogów

```
server/
├── config/          # Konfiguracja
│   ├── database.js  # Sequelize + MySQL
│   └── redis.js     # Cache (Redis lub memory)
├── models/          # Modele Sequelize
│   ├── Skin.js      # Skiny CS2
│   ├── Price.js     # Historia cen
│   ├── Opportunity.js # Wykryte okazje
│   └── index.js     # Asocjacje
├── services/        # Logika biznesowa
│   ├── steamService.js      # Integracja Steam
│   ├── csfloatService.js    # Integracja CSFloat
│   ├── opportunityService.js # Wykrywanie okazji
│   └── alertService.js      # System alertów
├── routes/          # Endpointy API
│   ├── opportunities.js
│   ├── skins.js
│   ├── prices.js
│   └── alerts.js
├── jobs/            # Zadania cykliczne
│   └── cronJobs.js  # Cron jobs
├── utils/           # Narzędzia
│   └── logger.js    # Winston logger
└── index.js         # Punkt wejścia
```

### Model danych

#### Skin
- Informacje o skinie (nazwa, broń, rzadkość)
- Linki do Steam i CSFloat
- Status aktywności

#### Price
- Cena z danego źródła (Steam/CSFloat)
- Cena po prowizji
- Wolumen, liczba ofert
- Timestamp

#### Opportunity
- Wykryta okazja arbitrażowa
- Spread, potencjalny zysk
- Kierunek (Steam→CSFloat lub odwrotnie)
- Status (active/expired/closed)

### Przepływ danych

1. **Cron Job** (co 12 minut):
   - Pobiera listę aktywnych skinów
   - Dla każdego skina:
     - Pobiera cenę z Steam
     - Pobiera cenę z CSFloat
     - Oblicza spread
     - Jeśli spread ≥ 8% i płynność OK → tworzy Opportunity
   - Wysyła alerty dla nowych okazji

2. **API Request**:
   - Frontend → Backend API
   - Backend → Baza danych
   - Zwraca dane w JSON

### Integracje

#### Steam Community Market
- **Endpoint:** `https://steamcommunity.com/market/priceoverview`
- **Metoda:** GET (publiczny endpoint)
- **Rate Limiting:** 200ms między requestami
- **Cache:** 5 minut
- **Prowizja:** 15%

#### CSFloat
- **Endpoint:** `https://csfloat.com/api/v1/listings`
- **Metoda:** GET (publiczne API)
- **Rate Limiting:** 100ms między requestami
- **Cache:** 5 minut
- **Prowizja:** 2%
- **API Key:** Opcjonalny (zwiększa limity)

### Cache Strategy

1. **Redis** (jeśli dostępny):
   - TTL: 5-10 minut
   - Klucze: `steam:price:{hashName}`, `csfloat:listings:{hashName}`

2. **Memory Cache** (fallback):
   - Map z TTL
   - Automatyczne czyszczenie wygasłych wpisów

### Logika wykrywania okazji

```javascript
function detectOpportunity(skin) {
  // 1. Pobierz ceny z obu źródeł
  steamPrice = getSteamPrice(skin)
  csfloatPrice = getCSFloatPrice(skin)
  
  // 2. Oblicz ceny po prowizjach
  steamAfterFee = steamPrice * (1 - 0.15)
  csfloatAfterFee = csfloatPrice * (1 + 0.02)
  
  // 3. Sprawdź warunki
  if (steamVolume < 5) return null
  spread = calculateSpread(steamAfterFee, csfloatAfterFee)
  if (spread < 8%) return null
  
  // 4. Określ kierunek
  if (steamAfterFee < csfloatAfterFee)
    direction = "buy_steam_sell_csfloat"
  else
    direction = "buy_csfloat_sell_steam"
  
  // 5. Utwórz opportunity
  return createOpportunity(...)
}
```

## Architektura Frontend

### Struktura komponentów

```
client/src/
├── components/
│   ├── Dashboard.js          # Główny widok
│   ├── OpportunityTable.js   # Tabela okazji
│   ├── Filters.js            # Filtry
│   ├── OpportunityDetail.js # Szczegóły okazji
│   ├── SkinDetail.js         # Szczegóły skina
│   └── Navbar.js            # Nawigacja
├── App.js                    # Router
└── index.js                 # Entry point
```

### Routing

- `/` - Dashboard (lista okazji)
- `/opportunity/:id` - Szczegóły okazji
- `/skin/:id` - Szczegóły skina

### State Management

- **Local State** (useState) - dla prostych komponentów
- **API Calls** (axios) - bezpośrednie zapytania do backendu
- **No Redux** - nie jest potrzebny dla MVP

### Komunikacja z API

```javascript
// Przykład
const response = await axios.get('/api/opportunities', {
  params: { minSpread: 8, weapon: 'AK-47' }
});
```

## Bezpieczeństwo

### Rate Limiting
- Express rate limiter: 100 requestów / 15 minut na IP

### CORS
- Skonfigurowany dla localhost w development
- W produkcji: tylko zaufane domeny

### Helmet
- Security headers
- XSS protection
- Content Security Policy

### Walidacja danych
- Sequelize validations
- API input validation

## Skalowalność

### Obecne ograniczenia MVP:
- Przetwarzanie 100 skinów na raz
- Cache w pamięci (max ~1000 wpisów)
- Single instance

### Możliwości rozbudowy:
- **Horizontal scaling:** Load balancer + multiple instances
- **Queue system:** Bull/BullMQ dla zadań
- **Database sharding:** Dla dużych wolumenów
- **CDN:** Dla statycznych assetów frontendu
- **Microservices:** Rozdzielenie serwisów (Steam, CSFloat)

## Monitoring

### Logging
- Winston logger
- Pliki: `logs/error.log`, `logs/combined.log`
- Poziomy: error, warn, info, debug

### Metryki (do implementacji):
- Liczba wykrytych okazji
- Czas odpowiedzi API
- Błędy integracji
- Wykorzystanie cache

## Deployment

### Development
```bash
npm run dev  # Backend + Frontend
```

### Production
1. Build frontendu: `npm run build`
2. PM2 dla backendu
3. Nginx reverse proxy
4. MySQL na osobnym serwerze
5. Redis dla cache

## Baza danych

### Relacje

```
Skin (1) ──< (N) Price
Skin (1) ──< (N) Opportunity
```

### Indeksy
- `skins.name` - UNIQUE
- `prices.skin_id, source, created_at` - Composite
- `opportunities.status, spread_percentage` - Composite

### Migracje (do implementacji)
- Obecnie: `sequelize.sync()` w development
- Produkcja: Sequelize migrations

## Testowanie

### Backend
- Unit tests: Jest
- Integration tests: Supertest
- (Do implementacji w przyszłości)

### Frontend
- Component tests: React Testing Library
- E2E tests: Cypress
- (Do implementacji w przyszłości)

