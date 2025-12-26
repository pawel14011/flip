# Przewodnik Testowania - CS2 Flip Analyzer

## Problem: Brak danych w aplikacji

Jeśli aplikacja się uruchomiła, ale nie widzisz skinów ani okazji, wykonaj poniższe kroki w kolejności.

---

## Scenariusz 1: Podstawowa weryfikacja (5 minut)

### Krok 1: Sprawdź połączenie z bazą danych

```bash
# W terminalu backendu sprawdź logi - powinno być:
# "Database connection established successfully."
# "Database synced."
```

**Jeśli widzisz błędy:**
- Sprawdź czy MySQL działa: `mysql -u root -p`
- Zweryfikuj dane w `.env` (DB_HOST, DB_USER, DB_PASSWORD)
- Sprawdź czy baza `cs2_flip_analyzer` istnieje

### Krok 2: Sprawdź czy tabele zostały utworzone

```bash
# Zaloguj się do MySQL
mysql -u root -p

# Wybierz bazę
USE cs2_flip_analyzer;

# Sprawdź tabele
SHOW TABLES;
# Powinno pokazać: skins, prices, opportunities

# Sprawdź czy są skiny
SELECT COUNT(*) FROM skins;
```

**Jeśli tabele nie istnieją:**
- Uruchom ponownie serwer - Sequelize powinien je utworzyć
- Lub uruchom: `npm run init-db`

### Krok 3: Dodaj przykładowe skiny

```bash
# Uruchom skrypt inicjalizacji
npm run init-db
```

**Oczekiwany wynik:**
```
Database connection established.
Database synced.
Created: AK-47 | Redline (Field-Tested)
Created: AWP | Asiimov (Field-Tested)
...
Database initialization completed.
```

### Krok 4: Sprawdź API bezpośrednio

Otwórz w przeglądarce lub użyj curl:

```bash
# Health check
curl http://localhost:5000/api/health

# Lista skinów
curl http://localhost:5000/api/skins

# Lista okazji (pusta na początku)
curl http://localhost:5000/api/opportunities
```

---

## Scenariusz 2: Ręczne skanowanie (10 minut)

### Krok 1: Uruchom ręczne skanowanie przez API

**Opcja A - Przez przeglądarkę:**
1. Otwórz: http://localhost:5000/api/opportunities/scan
2. Użyj metody POST (możesz użyć Postman lub curl)

**Opcja B - Przez curl:**
```bash
curl -X POST http://localhost:5000/api/opportunities/scan
```

**Opcja C - Przez interfejs:**
1. Otwórz http://localhost:3000
2. Kliknij przycisk "Trigger Scan"

### Krok 2: Obserwuj logi backendu

W terminalu backendu powinieneś zobaczyć:
```
Scanning 5 skins for opportunities...
Steam API error (attempt 1/3): ...
CSFloat API error (attempt 1/3): ...
Found 0 opportunities
```

**Możliwe problemy:**
- **Steam API blokuje requesty** - Steam ma agresywne rate limiting
- **CSFloat API nie odpowiada** - Sprawdź połączenie internetowe
- **Brak danych dla skinów** - Niektóre skiny mogą nie mieć ofert

### Krok 3: Sprawdź czy ceny zostały zapisane

```sql
-- W MySQL
SELECT * FROM prices ORDER BY created_at DESC LIMIT 10;
```

Jeśli widzisz rekordy - integracja działa!

---

## Scenariusz 3: Test z rzeczywistymi danymi (15 minut)

### Krok 1: Dodaj popularne skiny z wysokim wolumenem

Użyj skryptu testowego:
```bash
node server/scripts/addTestSkins.js
```

Lub ręcznie przez API:
```bash
curl -X POST http://localhost:5000/api/skins \
  -H "Content-Type: application/json" \
  -d '{
    "name": "AK-47 | Redline (Field-Tested)",
    "weapon": "AK-47",
    "rarity": "Classified",
    "steam_market_hash_name": "AK-47 | Redline (Field-Tested)",
    "active": true
  }'
```

### Krok 2: Sprawdź ceny bezpośrednio z API

**Test Steam:**
```bash
# W Node.js REPL lub osobny skrypt
node -e "
const steam = require('./server/services/steamService');
steam.getPriceOverview('AK-47 | Redline (Field-Tested)')
  .then(data => console.log('Steam:', data))
  .catch(err => console.error('Error:', err));
"
```

**Test CSFloat:**
```bash
node -e "
const csfloat = require('./server/services/csfloatService');
csfloat.getListings('AK-47 | Redline (Field-Tested)')
  .then(data => console.log('CSFloat:', data))
  .catch(err => console.error('Error:', err));
"
```

### Krok 3: Uruchom skanowanie z obniżonymi progami (test)

Tymczasowo zmień w `server/services/opportunityService.js`:
```javascript
const MIN_SPREAD_PERCENTAGE = 1.0; // Zamiast 8.0 (tylko do testów!)
const MIN_STEAM_VOLUME = 1; // Zamiast 5
```

Uruchom ponownie serwer i skanowanie.

---

## Scenariusz 4: Test z mockowymi danymi (5 minut)

Jeśli API zewnętrzne nie działają, możesz przetestować z mockowymi danymi:

### Krok 1: Użyj skryptu testowego

```bash
node server/scripts/addMockData.js
```

Ten skrypt:
- Dodaje przykładowe skiny
- Tworzy mockowe ceny
- Tworzy przykładowe okazje

### Krok 2: Sprawdź w interfejsie

Otwórz http://localhost:3000 - powinieneś zobaczyć dane testowe.

---

## Scenariusz 5: Debugowanie krok po kroku

### Problem: Brak skinów w bazie

**Rozwiązanie:**
```bash
# 1. Sprawdź czy są skiny
mysql -u root -p -e "USE cs2_flip_analyzer; SELECT * FROM skins;"

# 2. Jeśli puste, dodaj ręcznie
npm run init-db

# 3. Lub przez API
curl -X POST http://localhost:5000/api/skins \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Skin","weapon":"AK-47","steam_market_hash_name":"Test Skin","active":true}'
```

### Problem: Skanowanie nie znajduje okazji

**Możliwe przyczyny:**
1. **Spread < 8%** - Obniż próg testowo
2. **Brak płynności na Steam** - Sprawdź `volume24h` w logach
3. **Błędy API** - Sprawdź logi backendu

**Debug:**
```javascript
// W server/services/opportunityService.js dodaj więcej logów:
logger.info(`Skin: ${skin.name}, Steam: ${steamPriceData}, CSFloat: ${csfloatPriceData}`);
logger.info(`Spread: ${spread}%, Volume: ${steamPriceData.volume24h}`);
```

### Problem: API nie odpowiada

**Steam:**
- Steam może blokować requesty z powodu rate limiting
- Spróbuj z innym IP/VPN
- Zwiększ opóźnienia w `steamService.js`

**CSFloat:**
- Sprawdź czy endpoint jest dostępny: https://csfloat.com/api/v1/listings?market_hash_name=AK-47%20%7C%20Redline
- Może wymagać API key (sprawdź dokumentację CSFloat)

---

## Scenariusz 6: Testowanie interfejsu użytkownika

### Krok 1: Sprawdź czy frontend łączy się z backendem

1. Otwórz http://localhost:3000
2. Otwórz DevTools (F12) → Network
3. Sprawdź requesty do `/api/opportunities`
4. Jeśli 404 - sprawdź proxy w `client/package.json`

### Krok 2: Test z mockowymi danymi

Dodaj dane testowe i sprawdź:
- Czy tabela się wyświetla
- Czy filtry działają
- Czy sortowanie działa
- Czy szczegóły okazji się ładują

---

## Szybkie komendy diagnostyczne

```bash
# 1. Sprawdź status bazy
mysql -u root -p -e "USE cs2_flip_analyzer; SELECT COUNT(*) as skins FROM skins; SELECT COUNT(*) as prices FROM prices; SELECT COUNT(*) as opportunities FROM opportunities;"

# 2. Sprawdź ostatnie ceny
mysql -u root -p -e "USE cs2_flip_analyzer; SELECT s.name, p.source, p.price_usd, p.created_at FROM prices p JOIN skins s ON p.skin_id = s.id ORDER BY p.created_at DESC LIMIT 10;"

# 3. Sprawdź aktywne okazje
mysql -u root -p -e "USE cs2_flip_analyzer; SELECT o.id, s.name, o.spread_percentage, o.profit_potential_usd FROM opportunities o JOIN skins s ON o.skin_id = s.id WHERE o.status = 'active' ORDER BY o.spread_percentage DESC LIMIT 10;"

# 4. Test API
curl http://localhost:5000/api/health
curl http://localhost:5000/api/skins | jq
curl http://localhost:5000/api/opportunities | jq
```

---

## Najczęstsze problemy i rozwiązania

| Problem | Przyczyna | Rozwiązanie |
|---------|-----------|-------------|
| Brak skinów | Baza pusta | `npm run init-db` |
| Brak okazji | Spread < 8% lub brak płynności | Obniż próg testowo lub dodaj skiny z wysokim wolumenem |
| Błędy Steam API | Rate limiting | Zwiększ opóźnienia, użyj proxy |
| Błędy CSFloat | Endpoint zmieniony | Sprawdź dokumentację API |
| Frontend nie ładuje danych | CORS/Proxy | Sprawdź `client/package.json` proxy |
| Błąd połączenia z DB | Złe dane w .env | Zweryfikuj DB_HOST, DB_USER, DB_PASSWORD |

---

## Następne kroki po pomyślnym teście

1. ✅ Baza działa
2. ✅ Skiny są w bazie
3. ✅ Skanowanie działa (nawet jeśli 0 okazji)
4. ✅ Frontend wyświetla dane
5. ⏭️ Dodaj więcej skinów
6. ⏭️ Skonfiguruj cron jobs
7. ⏭️ Skonfiguruj alerty

