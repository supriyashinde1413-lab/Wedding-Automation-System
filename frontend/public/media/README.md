# Replaceable Wedding Media Assets

Drop your real wedding photos and highlight videos into this directory to update the public AURA wedding invitation website without changing component code:

## Images (`public/media/images/`)
- `hero-couple.jpg` — Full-screen cinematic hero couple portrait (recommended 16:9, ~1600px wide, <350 KB)
- `prewedding-1.jpg` .. `prewedding-4.jpg` — Pre-wedding gallery photos
- `haldi-1.jpg`, `haldi-2.jpg` — Haldi ceremony photos
- `mehendi-1.jpg`, `mehendi-2.jpg` — Mehendi ceremony photos
- `sangeet-1.jpg`, `sangeet-2.jpg` — Sangeet night photos
- `wedding-1.jpg`, `wedding-2.jpg` — Vivah Sanskar & Pheras photos
- `venue-palace.jpg` — Wedding venue exterior/courtyard photo
- `video-poster.jpg` — 16:9 poster frame shown before the wedding film plays

## Videos (`public/media/videos/`)
- `wedding-film.mp4` and/or `wedding-film.webm` — Wedding highlight / teaser film (recommended 720p/1080p H.264 MP4 with fast-start or VP9 WebM)

To add more photos, change paths, or switch to CDN URLs, edit `frontend/src/components/publicWeddingMedia.ts` and `frontend/src/components/publicWeddingTranslations.ts`.
