# Data Plan

## Context provenance
- `হ্যাঁ, হুবহু ওই রকম সাইট বানাও` (verbatim build request; user wants an exact replica of the referenced Facebook reel site)
- Reel details supplied by parent: Hotel Mongibello EST1957 Sicilia, glowing lion intro with skip, ice-blue header (Rooms Dining Spa Experiences Contact, gold Book), hero painterly Sicilian sunset with volcano and billboard HOTEL 1KM, booking bar check-in/out/guests, scroll cinematic journey chapters START ARRIVAL PALACE LOBBY SUITES POOL GYM SPA BEACH SUNSET with progress car marker, each scene headline/copy/CTA, pool volcano slide, gym, spa, beach cabanas, sunset sea logo finale.
- Standing user preferences from prior builds in this conversation: Bengali/English bilingual, prices in taka (৳) not dollars, dark/light mode, beautiful Bengali font, professional complete feature set, premium 3D/parallax, smooth on mobile.

## Tested sources
### Image search (real photos for each cinematic scene)
**Used by**: build-time download into client/src/assets (owned bytes, rendered locally)
**Test command**: `/opt/hatch/bin/image-search "Sicily Mount Etna sunset luxury hotel" --max-results 4` plus queries for lobby, suites, pool+volcano, spa, beach cabanas, gym, dining terrace
**Sample output**: Hero candidate — San Domenico Palace Taormina at sunset with Mt Etna (elliestraveltips Messina photo, descriptive match for palace+volcano+sunset); Lobby — Prestbury Travel San Domenico Palace lobby gallery photo; Suites — Prestbury Belmond Villa Sant'Andrea exclusive suite with sea-view balcony; Pool — East Bali Resort infinity pool with volcano at sunset; Spa — Hotel Management Network candlelit spa treatment room; Beach — OnTheBeach Grand Palladium Sicilia cabanas at sunset; Dining — Wine in Sicily terrace at dusk over the sea; Gym — Trvl Media luxury hotel gym interior.
**Processing**: Preflight each chosen URL with `curl -fsSLI -A Mozilla/5.0 -H Referer` — lobby, suite, spa, beach, dining all returned HTTP 200 image/jpeg. Download accepted bytes at build time into client/src/assets, verify with `gm identify` (long edge ≥1000px), import in client. Rejected: pinimg/gartenmi pool shot (untrusted host), query-string-heavy CDN URLs where a clean media_url existed.

## Long-term data behavior
- **Refresh policy**: No live external data; scene photos are build-time owned assets. Room catalog is the hotel's own published content stored in DB seed-once via migration-safe insert in listRooms handler fallback (static catalog in code, bookings persisted).
- **Growth**: Bookings and saved rooms grow with user use; list newest first.
- **Ordering**: Journey chapters in fixed reel order; rooms by price ascending; bookings by creation desc.
- **Time semantics**: Check-in/check-out are plain calendar dates chosen by the user; availability = overlapping confirmed bookings count vs room inventory count; totals = nights × nightly ৳ price.

## Rejected approaches
- **Tried**: Hotlinking search-result CDN URLs directly
  **Why rejected**: Expiring/facebook CDN URLs 401 from published origin; bytes are copied into artifact-owned assets instead.
- **Tried**: Full WebGL 3D hotel model
  **Why rejected**: Heavy on mobile and slow to load; the reel's effect is a scroll-driven cinematic camera, reproduced faithfully with layered parallax, scale/translate on scroll progress, and a sticky progress rail with moving car marker — smooth 60fps on phones.
