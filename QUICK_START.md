# Szybki Start - Testowanie Aplikacji

## 🚀 Najszybszy sposób na przetestowanie (3 minuty)

### Opcja 1: Mockowe dane (najszybsze - bez API)

```bash
# 1. Uruchom mockowe dane (tworzy skiny, ceny i okazje)
npm run test:mock-data

# 2. Otwórz aplikację
# Frontend: http://localhost:3000
# Powinieneś zobaczyć dane testowe!
```

### Opcja 2: Test z prawdziwymi API

```bash
# 1. Dodaj popularne skiny
npm run test:add-skins

# 2. Przetestuj API
npm run test:apis

# 3. Uruchom skanowanie przez interfejs lub API
# W przeglądarce: http://localhost:3000 → "Trigger Scan"
# Lub przez curl:
curl -X POST http://localhost:5000/api/opportunities/scan
```

---

## 📋 Checklist testowy

- [ ] Aplikacja się uruchomiła (`npm run dev`)
- [ ] Baza danych działa (sprawdź logi: "Database connection established")
- [ ] Tabele istnieją (sprawdź w MySQL lub uruchom `npm run init-db`)
- [ ] Skiny są w bazie (`npm run test:add-skins` lub `npm run init-db`)
- [ ] Mockowe dane działają (`npm run test:mock-data`)
- [ ] API testy przechodzą (`npm run test:apis`)
- [ ] Frontend wyświetla dane (http://localhost:3000)
- [ ] Skanowanie działa (przycisk "Trigger Scan")

---

## 🔍 Diagnostyka

### Problem: "No opportunities found"

**Rozwiązania:**
1. Użyj mockowych danych: `npm run test:mock-data`
2. Sprawdź czy są skiny: `curl http://localhost:5000/api/skins`
3. Sprawdź logi backendu podczas skanowania
4. Obniż próg spread (tymczasowo w `opportunityService.js`)

### Problem: "Cannot connect to database"

**Rozwiązania:**
1. Sprawdź czy MySQL działa
2. Zweryfikuj `.env` (DB_HOST, DB_USER, DB_PASSWORD)
3. Sprawdź czy baza `cs2_flip_analyzer` istnieje

### Problem: "API errors"

**Rozwiązania:**
1. Steam może blokować - użyj mockowych danych
2. CSFloat może wymagać API key
3. Sprawdź połączenie internetowe
4. Użyj `npm run test:apis` do diagnostyki

---

## 📊 Sprawdzenie danych w bazie

```sql
-- W MySQL
USE cs2_flip_analyzer;

-- Liczba skinów
SELECT COUNT(*) FROM skins;

-- Liczba cen
SELECT COUNT(*) FROM prices;

-- Liczba okazji
SELECT COUNT(*) FROM opportunities WHERE status = 'active';

-- Ostatnie ceny
SELECT s.name, p.source, p.price_usd, p.created_at 
FROM prices p 
JOIN skins s ON p.skin_id = s.id 
ORDER BY p.created_at DESC 
LIMIT 10;

-- Aktywne okazje
SELECT s.name, o.spread_percentage, o.profit_potential_usd 
FROM opportunities o 
JOIN skins s ON o.skin_id = s.id 
WHERE o.status = 'active' 
ORDER BY o.spread_percentage DESC;
```

---

## 🎯 Scenariusze testowe

### Scenariusz A: Szybki test UI
```bash
npm run test:mock-data
# Otwórz http://localhost:3000
# Powinieneś zobaczyć 4 okazje z różnymi spreadami
```

### Scenariusz B: Test z prawdziwymi danymi
```bash
npm run test:add-skins    # Dodaj 15 popularnych skinów
npm run test:apis         # Sprawdź czy API działają
# W interfejsie kliknij "Trigger Scan"
# Poczekaj 1-2 minuty (API mają rate limiting)
```

### Scenariusz C: Pełny test
```bash
npm run init-db           # Podstawowe skiny
npm run test:add-skins    # Więcej skinów
npm run test:apis         # Test API
# Uruchom skanowanie
# Sprawdź logi
# Sprawdź interfejs
```

---

## 💡 Wskazówki

1. **Zacznij od mockowych danych** - najszybsze sprawdzenie czy wszystko działa
2. **Sprawdź logi backendu** - tam zobaczysz co się dzieje podczas skanowania
3. **Użyj DevTools** - sprawdź Network tab w przeglądarce
4. **Testuj API bezpośrednio** - użyj curl lub Postman
5. **Sprawdź bazę danych** - czasem dane są, ale frontend ich nie wyświetla

---

## 📞 Następne kroki

Po pomyślnym teście:
1. Dodaj więcej skinów do śledzenia
2. Skonfiguruj cron jobs (automatyczne skanowanie)
3. Skonfiguruj alerty (Discord/Email)
4. Dostosuj progi (MIN_SPREAD_PERCENTAGE, MIN_STEAM_VOLUME)

