# Automatyczne Odkrywanie Skinów

Aplikacja automatycznie pobiera skiny z zewnętrznych API (Steam i CSFloat) i porównuje ceny, **bez konieczności ręcznego dodawania skinów do bazy**.

## Jak to działa

### 1. Automatyczne odkrywanie skinów

Aplikacja automatycznie:
- **Przeszukuje Steam Market** - znajduje popularne skiny z wysokim wolumenem
- **Przeszukuje CSFloat** - znajduje skiny dostępne na platformie
- **Dodaje do bazy** - tylko skiny z wystarczającym wolumenem (≥10 transakcji/24h)
- **Pobiera metadane** - broń, rzadkość, obrazy z CSFloat

### 2. Automatyczne skanowanie cen

Dla każdego odkrytego skina:
- Pobiera cenę z **Steam** (z uwzględnieniem prowizji 15%)
- Pobiera cenę z **CSFloat** (z uwzględnieniem prowizji 2%)
- Oblicza **spread** między rynkami
- Tworzy **okazję** jeśli spread ≥ 8% i wystarczająca płynność

### 3. Harmonogram automatyczny

- **Co 15 minut**: Auto-discovery + skanowanie okazji
- **Codziennie o 3:00**: Głębsze odkrywanie nowych skinów (200 skinów)

## Użycie

### Przez interfejs

1. Otwórz http://localhost:3000
2. Kliknij **"Auto-Discover & Scan"**
3. Aplikacja automatycznie:
   - Znajdzie nowe skiny z Steam i CSFloat
   - Doda je do bazy
   - Skanuje ceny i znajdzie okazje

### Przez API

```bash
# Auto-discovery + skanowanie
curl -X POST http://localhost:5000/api/opportunities/auto-discover

# Tylko odkrywanie skinów
curl -X POST http://localhost:5000/api/skins/discover \
  -H "Content-Type: application/json" \
  -d '{"source": "steam", "limit": 100}'

# Skanowanie rynku bez dodawania do bazy
curl -X POST http://localhost:5000/api/opportunities/scan-market \
  -H "Content-Type: application/json" \
  -d '{"limit": 50}'
```

## Kryteria odkrywania

Skin zostanie dodany do bazy jeśli:
- ✅ Ma wolumen ≥ 10 transakcji/24h na Steam
- ✅ Jest dostępny na obu platformach (Steam + CSFloat)
- ✅ Ma cenę > $0.01

## Proces automatyczny

```
1. Wyszukiwanie popularnych skinów
   ↓
2. Sprawdzanie wolumenu na Steam
   ↓
3. Sprawdzanie dostępności na CSFloat
   ↓
4. Dodanie do bazy (jeśli spełnia kryteria)
   ↓
5. Pobranie cen z obu platform
   ↓
6. Obliczenie spreadu
   ↓
7. Utworzenie okazji (jeśli spread ≥ 8%)
```

## Przykładowe zapytania

Aplikacja automatycznie przeszukuje:
- Wszystkie popularne skiny (puste zapytanie)
- Konkretne bronie (AK-47, AWP, M4A4, etc.)
- Popularne noże (Karambit, Butterfly, etc.)

## Konfiguracja

W `server/services/skinDiscoveryService.js`:

```javascript
const MIN_VOLUME_FOR_TRACKING = 10; // Minimum volume
const MAX_SKINS_TO_DISCOVER = 200;  // Max per run
```

W `server/jobs/cronJobs.js`:

```javascript
// Co 15 minut
'*/15 * * * *'

// Codziennie o 3:00
'0 3 * * *'
```

## Monitorowanie

Sprawdź logi backendu, aby zobaczyć:
```
Discovering skins from Steam Market (limit: 100)...
Discovered new skin: AK-47 | Redline (Field-Tested) (Volume: 25)
Scanning 150 skins for opportunities...
Found 5 opportunities
```

## Uwagi

- **Rate limiting**: Aplikacja automatycznie ogranicza zapytania do API
- **Cache**: Używa cache, aby nie pobierać tych samych danych wielokrotnie
- **Błędy**: Jeśli API nie odpowiada, aplikacja kontynuuje z następnymi skinami
- **Duplikaty**: Automatycznie wykrywa i pomija skiny już w bazie

## Rozwiązywanie problemów

### Problem: Nie znajduje skinów

**Sprawdź:**
1. Czy Steam API odpowiada (może blokować requesty)
2. Czy CSFloat API działa
3. Logi backendu - tam zobaczysz błędy

**Rozwiązanie:**
- Zwiększ `MIN_VOLUME_FOR_TRACKING` (mniej restrykcyjne)
- Sprawdź rate limiting w `steamService.js` i `csfloatService.js`

### Problem: Zbyt mało okazji

**Możliwe przyczyny:**
- Spread < 8% (obniż próg testowo w `opportunityService.js`)
- Niska płynność na Steam
- Ceny są zbyt podobne między rynkami

**Rozwiązanie:**
- Obniż `MIN_SPREAD_PERCENTAGE` tymczasowo do testów
- Sprawdź czy ceny są aktualne (cache może być stary)

## Przykład użycia

```bash
# 1. Uruchom aplikację
npm run dev

# 2. W interfejsie kliknij "Auto-Discover & Scan"
# Lub przez API:
curl -X POST http://localhost:5000/api/opportunities/auto-discover

# 3. Sprawdź wyniki
curl http://localhost:5000/api/opportunities | jq
curl http://localhost:5000/api/skins | jq
```

Aplikacja automatycznie znajdzie skiny i okazje - **nie musisz ręcznie dodawać skinów!**

