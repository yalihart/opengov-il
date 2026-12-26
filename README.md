# OpenGov IL

Fast, anonymous, trilingual (**Hebrew RTL**, **English LTR**, **Arabic RTL**) open-source explorer for official Israeli public government records from [data.gov.il](https://data.gov.il).

## Features
- **Zero Server Database & 100% Anonymous:** Stateless live upstream fan-out to official `data.gov.il` CKAN APIs with a bounded in-memory LRU cache (`<48 MiB` ceiling). No accounts, no login, no server tracking; recent & pinned items live in browser `localStorage`.
- **Universal Smart Search:** Auto-detects 7–8 digit Israeli license plates, 15-digit pet microchips, 9-digit company/amuta IDs, Ben Gurion flight codes, and free text — with instant vehicle autocomplete and desktop keyboard shortcuts (`/`, `⌘K`, `↑`/`↓`, `Enter`, `Esc`).
- **On-Device Camera Scan (Zero Upload):** Lazy-loaded client-side `tesseract.js` + native `BarcodeDetector` / `zxing-wasm` fallback for scanning license plates and microchip barcodes 100% locally.
- **5 v1 Verticals + Table Explorer:**
  1. **Vehicles (Flagship):** 16 MoT registries (Main, Continuation, Motorcycles, Public, Personal Import, Heavy, Off-Road/Cancelled, WLTP, Open Recalls, Private & Ownership History, Disabled Parking Tag, Original Importer List Prices `mehir_yevuan`), live Pledge ID check (`mashkonot`), red-flag verdict strip, and Wikimedia Commons reference model photo with body-type silhouette fallback.
  2. **Companies & Nonprofits:** Registrar of Companies (`ica_companies` + law-violating `מפרה` flag), Slated for Deletion (`ica-deletion`), Nonprofits (`moj-amutot`), and Proper Management (`ניהול תקין`).
  3. **Ben Gurion Live Flights & Land Borders:** Live TLV arrivals/departures + official IAA links for Taba, Yitzhak Rabin, Jordan River, and Allenby crossings.
  4. **Infrastructure & Local:** Interactive dark Leaflet map (GPS layers only: Municipal Shelters, Cellular Antennas with `EPSG:2039` ITM→WGS84 conversion, Transit Stops) + searchable EV Chargers table + "Near me" & 1-tap Waze/Google/Apple Maps navigation.
  5. **Dogs & Pets:** 15-digit ISO microchip lookup behind a pluggable `DogsAdapter` server interface with graceful fallback to the official MoAG portal.
  6. **Dataset Table Explorer:** Filter, sort, and export CSV (with formula-injection protection) or JSON.

## Development
```bash
npm install
npm run dev
```

## Verification
```bash
npm run check
npm run test
npm run build
```

## License
MIT — see [LICENSE](./LICENSE).
