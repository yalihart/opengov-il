# Deploying OpenGov IL on Kamatera VPS

OpenGov IL is stateless (zero server database) and tuned for low-memory hosts (`NODE_OPTIONS=--max-old-space-size=192`, `MemoryMax=256M`, bounded in-memory LRU cache `<48 MiB`).

## 1. Build & Copy Artifact
```bash
npm ci
npm run build
```
Deploy `build/`, `package.json`, `package-lock.json` to `/opt/opengov-il/app` and install production dependencies (`npm ci --omit=dev`).

## 2. Install systemd Service
```bash
sudo cp deploy/opengov-il.service /etc/systemd/system/opengov-il.service
sudo systemctl daemon-reload
sudo systemctl enable --now opengov-il.service
sudo systemctl status opengov-il.service
```

## 3. Configure Nginx & TLS
```bash
sudo cp deploy/nginx-opengov.yalihart.com.conf /etc/nginx/sites-available/opengov.yalihart.com
sudo ln -sf /etc/nginx/sites-available/opengov.yalihart.com /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d opengov.yalihart.com
```

## 4. Verify Health
```bash
curl -fsS http://127.0.0.1:3060/api/health
```
