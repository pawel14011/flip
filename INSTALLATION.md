# Instrukcja Instalacji - CS2 Flip Analyzer

## Krok po kroku

### 1. Przygotowanie środowiska

#### Wymagania systemowe:
- Node.js 16+ (sprawdź: `node --version`)
- MySQL 8.0+ (sprawdź: `mysql --version`)
- Redis (opcjonalnie, ale zalecane)

#### Instalacja Node.js:
- Pobierz z: https://nodejs.org/
- Lub użyj nvm: `nvm install 16`

#### Instalacja MySQL:
- Windows: https://dev.mysql.com/downloads/installer/
- Linux: `sudo apt-get install mysql-server`
- macOS: `brew install mysql`

#### Instalacja Redis (opcjonalnie):
- Windows: https://github.com/microsoftarchive/redis/releases
- Linux: `sudo apt-get install redis-server`
- macOS: `brew install redis`

### 2. Konfiguracja bazy danych MySQL

```bash
# Zaloguj się do MySQL
mysql -u root -p

# Utwórz bazę danych
CREATE DATABASE cs2_flip_analyzer CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# Utwórz użytkownika (opcjonalnie)
CREATE USER 'cs2user'@'localhost' IDENTIFIED BY 'twoje_haslo';
GRANT ALL PRIVILEGES ON cs2_flip_analyzer.* TO 'cs2user'@'localhost';
FLUSH PRIVILEGES;

# Wyjdź
EXIT;
```

### 3. Instalacja zależności projektu

```bash
# Zainstaluj zależności backendu i frontendu
npm run install-all
```

### 4. Konfiguracja zmiennych środowiskowych

```bash
# Skopiuj plik przykładowy
cp .env.example .env

# Edytuj plik .env (użyj edytora tekstu)
# Windows: notepad .env
# Linux/Mac: nano .env
```

**Minimalna konfiguracja `.env`:**
```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=cs2_flip_analyzer
DB_USER=root
DB_PASSWORD=twoje_haslo_mysql
PORT=5000
NODE_ENV=development
```

**Pełna konfiguracja z Redis i alertami:**
```env
# Server
PORT=5000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=cs2_flip_analyzer
DB_USER=root
DB_PASSWORD=twoje_haslo

# Redis
REDIS_URL=redis://localhost:6379

# CSFloat API (opcjonalnie)
CSFLOAT_API_KEY=

# Discord Webhook
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...

# Email
EMAIL_ENABLED=false
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=twoj_email@gmail.com
SMTP_PASSWORD=haslo_aplikacji
EMAIL_FROM=twoj_email@gmail.com
EMAIL_TO=odbiorca@gmail.com

# Alert Thresholds
ALERT_MIN_SPREAD=10
ALERT_MIN_PROFIT=5
```

### 5. Inicjalizacja bazy danych

```bash
# Utwórz katalog na logi
mkdir logs

# Zainicjalizuj bazę danych (opcjonalnie - dodaje przykładowe skiny)
npm run init-db
```

### 6. Uruchomienie aplikacji

#### Tryb deweloperski (backend + frontend jednocześnie):
```bash
npm run dev
```

#### Lub osobno:

**Terminal 1 - Backend:**
```bash
npm run server
```

**Terminal 2 - Frontend:**
```bash
npm run client
```

### 7. Dostęp do aplikacji

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000
- **Health Check:** http://localhost:5000/api/health

### 8. Konfiguracja Discord Webhook (opcjonalnie)

1. Otwórz Discord i przejdź do ustawień serwera
2. Kanały → Wybierz kanał → Edytuj kanał
3. Integracje → Webhooks → Nowy webhook
4. Skopiuj URL webhooka
5. Dodaj do `.env`:
   ```
   DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
   ```

### 9. Konfiguracja Email (opcjonalnie)

#### Dla Gmail:
1. Włącz 2-czynnikowe uwierzytelnianie
2. Wygeneruj hasło aplikacji:
   - Konto Google → Bezpieczeństwo → Hasła aplikacji
3. Użyj hasła aplikacji jako `SMTP_PASSWORD`

#### Dla innych dostawców:
- Sprawdź ustawienia SMTP w dokumentacji dostawcy

### 10. Testowanie

1. **Sprawdź połączenie z bazą:**
   - Otwórz http://localhost:5000/api/health
   - Powinno zwrócić: `{"status":"ok","timestamp":"..."}`

2. **Ręczne skanowanie:**
   - W interfejsie kliknij "Trigger Scan"
   - Lub użyj API: `POST http://localhost:5000/api/opportunities/scan`

3. **Sprawdź logi:**
   - Backend loguje do konsoli i plików w `logs/`

## Rozwiązywanie problemów

### Błąd połączenia z MySQL:
```
Error: connect ECONNREFUSED
```
**Rozwiązanie:**
- Sprawdź czy MySQL działa: `mysql -u root -p`
- Zweryfikuj dane w `.env`
- Sprawdź port MySQL (domyślnie 3306)

### Błąd Redis:
```
Redis Client Error
```
**Rozwiązanie:**
- Redis jest opcjonalny - aplikacja użyje cache w pamięci
- Lub zainstaluj i uruchom Redis

### Błąd portu zajętego:
```
Error: listen EADDRINUSE: address already in use :::5000
```
**Rozwiązanie:**
- Zmień port w `.env`: `PORT=5001`
- Lub zakończ proces używający portu

### Brak danych w interfejsie:
- Upewnij się, że dodałeś skiny do bazy (`npm run init-db`)
- Uruchom ręczne skanowanie
- Sprawdź logi w `logs/` i konsoli

### CORS errors:
- Upewnij się, że frontend używa proxy w `client/package.json`
- Lub skonfiguruj CORS w `server/index.js`

## Produkcja

### Build frontendu:
```bash
cd client
npm run build
```

### Użycie PM2:
```bash
npm install -g pm2
pm2 start server/index.js --name cs2-flip-analyzer
pm2 save
pm2 startup
```

### Nginx reverse proxy:
```nginx
server {
    listen 80;
    server_name twoja-domena.com;

    location / {
        root /path/to/client/build;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Wsparcie

W razie problemów sprawdź:
- Logi w `logs/`
- Konsolę przeglądarki (F12)
- Logi backendu w terminalu

