# Deploy: Pure & Sunny në VPS Ubuntu

Një proces Bun (TanStack Start + Hono) pas nginx, PostgreSQL lokal, systemd për nisjen dhe backup-in.

```
internet → nginx :443 ─┬─ /uploads/*  → /var/lib/pureandsunny/uploads  (direkt nga disku)
                       ├─ /assets/*   → .output/public/assets         (direkt nga disku)
                       └─ gjithçka tjetër → bun 127.0.0.1:3000
```

## 1. Përgatitja e serverit (një herë)

Ubuntu 24.04, si root:

```bash
apt update && apt install -y nginx postgresql postgresql-contrib certbot python3-certbot-nginx rsync git unzip ufw fail2ban
curl -fsSL https://bun.sh/install | BUN_INSTALL=/usr/local bash   # → /usr/local/bin/bun

ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw enable

useradd --system --create-home --home-dir /home/pureandsunny --shell /bin/bash pureandsunny
mkdir -p /var/www/pureandsunny && chown pureandsunny: /var/www/pureandsunny
mkdir -p /var/lib/pureandsunny/uploads /var/backups/pureandsunny
chown -R pureandsunny: /var/lib/pureandsunny /var/backups/pureandsunny
chmod 755 /var/lib/pureandsunny /var/lib/pureandsunny/uploads   # nginx duhet t'i lexojë fotot

# Lejo përdoruesin e app-it të bëjë vetëm restart të shërbimit
echo 'pureandsunny ALL=(root) NOPASSWD: /usr/bin/systemctl restart pureandsunny' > /etc/sudoers.d/pureandsunny
```

### PostgreSQL

```bash
sudo -u postgres psql <<'SQL'
CREATE ROLE pureandsunny LOGIN PASSWORD 'NJE-FJALEKALIM-I-FORTE';
CREATE DATABASE pureandsunny OWNER pureandsunny;
\c pureandsunny
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
SQL
```

Postgres dëgjon vetëm në localhost (default-i i Ubuntu), kështu që nuk duhet hapur porta 5432.

### Variablat e mjedisit

`/etc/pureandsunny.env` (`chmod 600`, pronar `pureandsunny`):

```
DATABASE_URL=postgres://pureandsunny:NJE-FJALEKALIM-I-FORTE@localhost:5432/pureandsunny
UPLOADS_DIR=/var/lib/pureandsunny/uploads
PUBLIC_SITE_URL=https://pureandsunny.com
NODE_ENV=production
HOST=127.0.0.1
PORT=3000
```

## 2. Kodi dhe build-i i parë

```bash
sudo -iu pureandsunny
git clone <repo-url> /var/www/pureandsunny   # ose rsync nga kompjuteri yt
cd /var/www/pureandsunny
set -a; source /etc/pureandsunny.env; set +a
bun install --frozen-lockfile
bun run build
bun scripts/migrate.ts
```

## 3. Të dhënat e para (produktet, fotot, admini)

Fotot origjinale (~700 MB) nuk janë në git. Seed-i bëhet **lokalisht** dhe pastaj kopjohet në server databaza bashkë me fotot e përpunuara.

Në kompjuterin tënd:

```bash
bun run db:local && bun run db:seed          # nëse s'është bërë
pg_dump --format=custom --no-owner --no-acl postgres://postgres@localhost:5433/pureandsunny > ps.dump
rsync -av --progress .data/uploads/ root@SERVERI:/var/lib/pureandsunny/uploads/
scp ps.dump root@SERVERI:/tmp/
```

Në server:

```bash
chown -R pureandsunny: /var/lib/pureandsunny/uploads
sudo -u pureandsunny pg_restore --clean --if-exists --no-owner -d "postgres://pureandsunny:...@localhost/pureandsunny" /tmp/ps.dump
rm /tmp/ps.dump
```

> Përdoruesi i parë i adminit vjen bashkë me databazën. Fjalëkalimin e tij e gjen lokalisht te `.data/admin-credentials.txt`. **Ndryshoje menjëherë** te Paneli → Cilësimet.

## 4. systemd + nginx + TLS

```bash
cp /var/www/pureandsunny/deploy/pureandsunny.service /etc/systemd/system/
cp /var/www/pureandsunny/deploy/pureandsunny-backup.{service,timer} /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now pureandsunny pureandsunny-backup.timer

cp /var/www/pureandsunny/deploy/proxy.conf /etc/nginx/snippets/pureandsunny-proxy.conf
cp /var/www/pureandsunny/deploy/nginx.conf /etc/nginx/sites-available/pureandsunny
ln -s /etc/nginx/sites-available/pureandsunny /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
```

Certifikata e parë: DNS-i i `pureandsunny.com` dhe `www` duhet të tregojë te IP-ja e serverit. Komento përkohësisht dy bllokqet `listen 443` (nginx s'niset pa certifikatë), pastaj:

```bash
nginx -t && systemctl reload nginx
certbot certonly --webroot -w /var/www/html -d pureandsunny.com -d www.pureandsunny.com
# hiq komentet nga bllokqet 443
nginx -t && systemctl reload nginx
```

Certbot e rinovon vetë certifikatën (timer `certbot.timer`).

## 5. Përditësimet e mëvonshme

```bash
sudo -iu pureandsunny
cd /var/www/pureandsunny && ./deploy/deploy.sh
```

Ky script bën: `git pull` → `bun install` → `build` → migrimet → restart → health check.

## Kontrolli dhe problemet

| Çfarë | Komanda |
|---|---|
| Log-et e app-it | `journalctl -u pureandsunny -f` |
| Statusi | `systemctl status pureandsunny` |
| Backup manual | `sudo -u pureandsunny /var/www/pureandsunny/deploy/backup.sh` |
| Backup-et | `/var/backups/pureandsunny/db/*.dump` (14 ditë) |
| Rikthim nga backup | `pg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" FILE.dump` |

- **Njoftimet live në panel nuk vijnë:** kontrollo që blloku `location = /api/admin/events` ka `proxy_buffering off`.
- **Fotot japin 404:** `ls /var/lib/pureandsunny/uploads | head` dhe lejet (`chmod 755`).
- **Rate limit 429 te checkout:** nginx lejon 20 kërkesa/min për IP te endpoint-et që shkruajnë. App-i ka limitin e vet sipas `X-Real-IP`, të cilin nginx e mbishkruan gjithmonë.

Backup-i jashtë serverit rekomandohet fort (p.sh. `rclone` drejt Backblaze B2 ose Hetzner Storage Box), sepse backup-et lokale nuk mbrojnë nga humbja e vetë serverit.
