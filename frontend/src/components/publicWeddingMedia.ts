/**
 * Central replaceable media configuration for the AURA Public Wedding Website.
 *
 * How to replace with actual couple photography & wedding films:
 * 1. Drop optimized images into `frontend/public/media/images/` keeping the same filenames
 *    (or update the paths/URLs below to point to your local files or CDN URLs).
 * 2. Drop your wedding highlight video (.mp4 and/or .webm) into `frontend/public/media/videos/`
 *    and update `film.sources` below. Both local paths and external HTTPS URLs are supported.
 * 3. Bilingual titles, captions, and ceremony descriptions live in `publicWeddingTranslations.ts`,
 *    keyed by each item's `id`.
 */

export type CeremonyKey = "haldi" | "mehendi" | "sangeet" | "wedding";

export interface MediaPhotoAsset {
  id: string;
  src: string;
  fallbackSrc?: string;
  aspect: "wide" | "landscape" | "portrait";
  objectPosition?: string;
  width: number;
  height: number;
}

export interface VideoSourceAsset {
  src: string;
  type: string;
}

export interface PublicWeddingMediaConfig {
  hero: {
    coupleImage: string;
    fallbackImage: string;
    width: number;
    height: number;
  };
  venue: {
    palaceImage: string;
    fallbackImage: string;
    width: number;
    height: number;
  };
  preWeddingGallery: MediaPhotoAsset[];
  ceremonies: Record<CeremonyKey, MediaPhotoAsset[]>;
  intro: {
    poster: string;
    fallbackPoster: string;
    autoOpenDurationMs: number;
    sources: VideoSourceAsset[];
  };
  film: {
    poster: string;
    fallbackPoster: string;
    durationLabel: string;
    sources: VideoSourceAsset[];
  };
}

export const PUBLIC_WEDDING_MEDIA: PublicWeddingMediaConfig = {
  hero: {
    coupleImage: "/media/images/hero-couple.jpg",
    fallbackImage: "/media/images/venue-palace.jpg",
    width: 1376,
    height: 768,
  },
  venue: {
    palaceImage: "/media/images/venue-palace.jpg",
    fallbackImage: "/media/images/hero-couple.jpg",
    width: 1376,
    height: 768,
  },
  preWeddingGallery: [
    {
      id: "prewedding-boat",
      src: "/media/images/prewedding-1.jpg",
      fallbackSrc: "/media/images/hero-couple.jpg",
      aspect: "wide",
      objectPosition: "center 45%",
      width: 1200,
      height: 896,
    },
    {
      id: "prewedding-arches",
      src: "/media/images/prewedding-2.jpg",
      fallbackSrc: "/media/images/hero-couple.jpg",
      aspect: "portrait",
      objectPosition: "center 25%",
      width: 896,
      height: 1200,
    },
    {
      id: "prewedding-mogra",
      src: "/media/images/prewedding-3.jpg",
      fallbackSrc: "/media/images/hero-couple.jpg",
      aspect: "landscape",
      objectPosition: "center 30%",
      width: 1200,
      height: 896,
    },
    {
      id: "prewedding-jharokha",
      src: "/media/images/prewedding-4.jpg",
      fallbackSrc: "/media/images/venue-palace.jpg",
      aspect: "portrait",
      objectPosition: "center 25%",
      width: 896,
      height: 1200,
    },
  ],
  ceremonies: {
    haldi: [
      {
        id: "haldi-urlis",
        src: "/media/images/haldi-1.jpg",
        fallbackSrc: "/media/images/hero-couple.jpg",
        aspect: "landscape",
        objectPosition: "center 35%",
        width: 1200,
        height: 896,
      },
      {
        id: "haldi-thali",
        src: "/media/images/haldi-2.jpg",
        fallbackSrc: "/media/images/haldi-1.jpg",
        aspect: "landscape",
        objectPosition: "center center",
        width: 1200,
        height: 896,
      },
    ],
    mehendi: [
      {
        id: "mehendi-courtyard",
        src: "/media/images/mehendi-1.jpg",
        fallbackSrc: "/media/images/hero-couple.jpg",
        aspect: "landscape",
        objectPosition: "center 25%",
        width: 1200,
        height: 896,
      },
      {
        id: "mehendi-hands",
        src: "/media/images/mehendi-2.jpg",
        fallbackSrc: "/media/images/mehendi-1.jpg",
        aspect: "landscape",
        objectPosition: "center center",
        width: 1200,
        height: 896,
      },
    ],
    sangeet: [
      {
        id: "sangeet-swirl",
        src: "/media/images/sangeet-1.jpg",
        fallbackSrc: "/media/images/hero-couple.jpg",
        aspect: "portrait",
        objectPosition: "center 20%",
        width: 853,
        height: 1280,
      },
      {
        id: "sangeet-stage",
        src: "/media/images/sangeet-2.jpg",
        fallbackSrc: "/media/images/sangeet-1.jpg",
        aspect: "landscape",
        objectPosition: "center 25%",
        width: 900,
        height: 814,
      },
    ],
    wedding: [
      {
        id: "wedding-varmala",
        src: "/media/images/wedding-1.jpg",
        fallbackSrc: "/media/images/hero-couple.jpg",
        aspect: "portrait",
        objectPosition: "center 22%",
        width: 960,
        height: 1229,
      },
      {
        id: "wedding-ritual",
        src: "/media/images/wedding-2.jpg",
        fallbackSrc: "/media/images/hero-couple.jpg",
        aspect: "landscape",
        objectPosition: "center center",
        width: 900,
        height: 601,
      },
    ],
  },
  intro: {
    poster: "/media/images/hero-couple.jpg",
    fallbackPoster: "/media/images/venue-palace.jpg",
    autoOpenDurationMs: 4500,
    // Add your Royal Gate / Shree Ganesh opening intro video (.mp4 / .webm) below if desired:
    // sources: [{ src: "/media/videos/ganesh-gate-intro.mp4", type: "video/mp4" }],
    sources: [],
  },
  film: {
    poster: "/media/images/video-poster.jpg",
    fallbackPoster: "/media/images/hero-couple.jpg",
    durationLabel: "0:15",
    sources: [
      // Add an MP4 source first when replacing with an H.264 MP4 wedding film:
      // { src: "/media/videos/wedding-film.mp4", type: "video/mp4" },
      {
        src: "/media/videos/wedding-film.webm",
        type: "video/webm",
      },
    ],
  },
};
