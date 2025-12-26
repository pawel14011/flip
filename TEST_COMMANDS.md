# Szybkie Komendy Testowe

## 🎯 Najszybsze rozwiązanie (1 komenda)

```bash
npm run test:mock-data
```
**To doda:**
- 4 skiny
- Ceny z ostatnich 7 dni
- 4 aktywne okazje z różnymi spreadami

**Następnie otwórz:** http://localhost:3000

---

## 📋 Komendy testowe

### Inicjalizacja danych

```bash
# Podstawowe skiny (5 skinów)
npm run init-db

# Popularne skiny do testów (15 skinów)
npm run test:add-skins

# Mockowe dane (skiny + ceny + okazje)
npm run test:mock-data
```

### Testowanie API

```bash
# Test integracji Steam i CSFloat
npm run test:apis
```

### Sprawdzanie stanu

```bash
# Diagnostyka aplikacji
curl http://localhost:5000/api/diagnostics | jq

# Lista skinów
curl http://localhost:5000/api/skins | jq

# Lista okazji
curl http://localhost:5000/api/opportunities | jq

# Health check
curl http://localhost:5000/api/health
```

### Ręczne skanowanie

```bash
# Przez API
curl -X POST http://localhost:5000/api/opportunities/scan

# Lub w interfejsie: http://localhost:3000 → "Trigger Scan"
```

---

## 🔍 Diagnostyka w MySQL

```sql
-- Połącz się z bazą
mysql -u root -p

USE cs2_flip_analyzer;

-- Sprawdź statystyki
SELECT 
  (SELECT COUNT(*) FROM skins) as skins,
  (SELECT COUNT(*) FROM prices) as prices,
  (SELECT COUNT(*) FROM opportunities WHERE status = 'active') as active_opps;

-- Ostatnie ceny
SELECT s.name, p.source, p.price_usd, p.created_at 
FROM prices p 
JOIN skins s ON p.skin_id = s.id 
ORDER BY p.created_at DESC 
LIMIT 10;

-- Aktywne okazje
SELECT s.name, o.spread_percentage, o.profit_potential_usd, o.detected_at
FROM opportunities o 
JOIN skins s ON o.skin_id = s.id 
WHERE o.status = 'active' 
ORDER BY o.spread_percentage DESC;
```

---

## 🚀 Scenariusz testowy (krok po kroku)

### Krok 1: Sprawdź czy aplikacja działa
```bash
curl http://localhost:5000/api/health
# Powinno zwrócić: {"status":"ok","timestamp":"..."}
```

### Krok 2: Sprawdź diagnostykę
```bash
curl http://localhost:5000/api/diagnostics
# Sprawdź czy database.connected = true
# Sprawdź ile jest skinów, cen, okazji
```

### Krok 3: Dodaj dane testowe
```bash
# Opcja A: Mockowe dane (najszybsze)
npm run test:mock-data

# Opcja B: Prawdziwe skiny
npm run test:add-skins
```

### Krok 4: Sprawdź w interfejsie
```
Otwórz: http://localhost:3000
Powinieneś zobaczyć dane!
```

### Krok 5: Testuj skanowanie
```
W interfejsie kliknij "Trigger Scan"
Lub przez API: curl -X POST http://localhost:5000/api/opportunities/scan
```

---

## ⚠️ Rozwiązywanie problemów

### Problem: "No skins in database"
```bash
npm run test:add-skins
# Lub
npm run init-db
```

### Problem: "No opportunities found"
```bash
# Dodaj mockowe dane (zawsze działa)
npm run test:mock-data

# Lub sprawdź API
npm run test:apis
```

### Problem: "Database connection error"
```bash
# Sprawdź MySQL
mysql -u root -p

# Sprawdź .env
cat .env | grep DB_
```

### Problem: "API errors"
```bash
# Test API
npm run test:apis

# Jeśli nie działa - użyj mockowych danych
npm run test:mock-data
```

---

## 📊 Endpoint diagnostyczny

**URL:** `GET /api/diagnostics`

**Zwraca:**
```json
{
  "database": {
    "connected": true,
    "skins": 15,
    "prices": 120,
    "opportunities": 4,
    "activeOpportunities": 2
  },
  "recent": {
    "skins": [...],
    "prices": [...],
    "opportunities": [...]
  },
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

**Użycie:**
```bash
curl http://localhost:5000/api/diagnostics | jq
```

---

## 💡 Wskazówki

1. **Zacznij od mockowych danych** - `npm run test:mock-data`
2. **Sprawdź diagnostykę** - `/api/diagnostics`
3. **Obserwuj logi backendu** - tam zobaczysz co się dzieje
4. **Użyj DevTools** - Network tab w przeglądarce
5. **Testuj API bezpośrednio** - curl lub Postman

---

## 🎯 Checklist

- [ ] Aplikacja uruchomiona (`npm run dev`)
- [ ] Health check działa (`/api/health`)
- [ ] Diagnostyka pokazuje dane (`/api/diagnostics`)
- [ ] Skiny w bazie (`npm run test:add-skins`)
- [ ] Mockowe dane działają (`npm run test:mock-data`)
- [ ] Frontend wyświetla dane (http://localhost:3000)
- [ ] Skanowanie działa ("Trigger Scan")

