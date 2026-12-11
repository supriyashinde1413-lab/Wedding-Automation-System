import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import "./PublicWeddingHome.css";
import {
  PUBLIC_WEDDING_TRANSLATIONS,
  type PublicLanguage,
} from "./publicWeddingTranslations";
import {
  PUBLIC_WEDDING_MEDIA,
  type CeremonyKey,
  type MediaPhotoAsset,
} from "./publicWeddingMedia";
import { InvitationCardDeck, type DeckCardImage } from "./InvitationCardDeck";
import { Floating3DPetals } from "./Floating3DPetals";
import { API_BASE } from "../config";
const LANGUAGE_STORAGE_KEY = "pwh_language";
const CEREMONY_ORDER: CeremonyKey[] = ["haldi", "mehendi", "sangeet", "wedding"];

function getInitialLanguage(): PublicLanguage {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return saved === "mr" ? "mr" : "en";
  } catch {
    return "en";
  }
}

interface PublicEventData {
  id: string;
  name: string;
  eventType: string;
  eventDate: string;
  startTime: string | null;
  endTime: string | null;
  venue: string | null;
  address: string | null;
  description: string | null;
  imageUrl?: string | null;
}

export interface DynamicImageInput {
  id?: string;
  src?: string;
  url?: string;
  fallbackSrc?: string;
  title?: string;
  subtitle?: string;
  alt?: string;
  aspect?: "wide" | "landscape" | "portrait";
  objectPosition?: string;
  width?: number;
  height?: number;
}

export interface DynamicVideoInput {
  src?: string;
  url?: string;
  type?: string;
  poster?: string;
}

interface WeddingData {
  id?: string;
  title?: string;
  slug?: string;
  coupleName?: string | null;
  brideName?: string | null;
  groomName?: string | null;
  bridePhoto?: string | null;
  groomPhoto?: string | null;
  brideFamily?: string | null;
  groomFamily?: string | null;
  weddingDate?: string | null;
  weddingEndDate?: string | null;
  description?: string | null;
  venue?: string | null;
  venueName?: string | null;
  venueLocation?: string | null;
  venueAddress?: string | null;
  primaryContactName?: string | null;
  primaryContactPhone?: string | null;
  primaryContactEmail?: string | null;
  theme?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  fontFamily?: string | null;
  logoUrl?: string | null;
  organizationName?: string | null;
  coverImage?: string | null;
  status?: string;
  events?: PublicEventData[];
  images?: Array<string | DynamicImageInput> | null;
  videos?: Array<string | DynamicVideoInput> | null;
  videoUrl?: string | null;
  videoPoster?: string | null;
  introVideoUrl?: string;
  introVideoPoster?: string | null;
}

interface PublicWeddingHomeProps {
  weddings?: WeddingData[];
  token?: string;
  coupleName?: string;
  weddingDate?: string;
  venue?: string;
  events?: PublicEventData[];
  images?: Array<string | DynamicImageInput>;
  videos?: Array<string | DynamicVideoInput>;
  introVideoUrl?: string;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

interface LightboxPhotoItem {
  id: string;
  src: string;
  fallbackSrc?: string;
  title: string;
  subtitle: string;
  alt: string;
  collectionLabel: string;
}

interface LuxuryPhotoProps {
  src: string;
  fallbackSrc?: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  objectPosition?: string;
  priority?: boolean;
}

const LuxuryPhoto: React.FC<LuxuryPhotoProps> = ({
  src,
  fallbackSrc,
  alt,
  width,
  height,
  className = "",
  objectPosition = "center center",
  priority = false,
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const activeSrc = failedSrc === src && fallbackSrc ? fallbackSrc : src;
  const loaded = loadedSrc === activeSrc;

  return (
    <img
      ref={(el) => {
        if (el?.complete && el.naturalWidth > 0 && loadedSrc !== activeSrc) {
          setLoadedSrc(activeSrc);
        }
      }}
      src={activeSrc}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
      onLoad={() => setLoadedSrc(activeSrc)}
      onError={() => {
        if (fallbackSrc && activeSrc !== fallbackSrc) {
          setFailedSrc(src);
        } else {
          setLoadedSrc(activeSrc);
        }
      }}
      style={{ objectPosition }}
      className={`pwh-img-fade ${loaded ? "is-loaded" : ""} ${className}`}
    />
  );
};

interface Tilt3DProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}

/** Smooth spring-physics 3D tilt card with golden specular highlight. */
const Tilt3D: React.FC<Tilt3DProps> = ({ children, className = "", maxTilt = 5.5 }) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(rawX, { stiffness: 220, damping: 24, mass: 0.5 });
  const rotateY = useSpring(rawY, { stiffness: 220, damping: 24, mass: 0.5 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    if (
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
        window.matchMedia?.("(hover: none)").matches)
    ) {
      return;
    }
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawY.set((px - 0.5) * 2 * maxTilt);
    rawX.set((0.5 - py) * 2 * maxTilt);
    el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
    const el = cardRef.current;
    if (el) {
      el.style.setProperty("--gx", "50%");
      el.style.setProperty("--gy", "50%");
    }
  };

  return (
    <div
      ref={cardRef}
      className={`pwh-tilt-3d ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <motion.div
        className="pwh-tilt-3d-inner"
        style={{
          rotateX,
          rotateY,
          transformPerspective: 1100,
          transformStyle: "preserve-3d",
        }}
      >
        {children}
      </motion.div>
    </div>
  );
};

interface Reveal3DProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

/** Layered 3D scroll reveal wrapper for walking-through-archways depth. */
const Reveal3D: React.FC<Reveal3DProps> = ({ children, className = "", delay = 0 }) => {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28, rotateX: 6, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformPerspective: 1200 }}
    >
      {children}
    </motion.div>
  );
};

export const PublicWeddingHome: React.FC<PublicWeddingHomeProps> = ({
  weddings = [],
  token,
  coupleName: coupleNameProp,
  weddingDate: weddingDateProp,
  venue: venueProp,
  events: eventsProp,
  images: imagesProp,
  videos: videosProp,
  introVideoUrl: introVideoUrlProp,
}) => {
  const navigate = useNavigate();
  const { slug } = useParams<{ slug?: string }>();

  const [language, setLanguage] = useState<PublicLanguage>(getInitialLanguage);
  const t = PUBLIC_WEDDING_TRANSLATIONS[language];

  // Hero 3D Scroll & Subtle Mouse Parallax
  const heroRef = useRef<HTMLElement | null>(null);
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroBgY = useTransform(heroScrollProgress, [0, 1], ["0%", "16%"]);
  const heroBgScale = useTransform(heroScrollProgress, [0, 1], [1.02, 1.12]);
  const heroContentY = useTransform(heroScrollProgress, [0, 1], ["0%", "9%"]);

  const heroRawRotateX = useMotionValue(0);
  const heroRawRotateY = useMotionValue(0);
  const heroTiltX = useSpring(heroRawRotateX, { stiffness: 120, damping: 22 });
  const heroTiltY = useSpring(heroRawRotateY, { stiffness: 120, damping: 22 });

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = heroRef.current;
    if (!el) return;
    if (
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
        window.matchMedia?.("(hover: none)").matches)
    ) {
      return;
    }
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    heroRawRotateY.set((px - 0.5) * 3.5);
    heroRawRotateX.set((0.5 - py) * 3.0);
  };

  const handleHeroMouseLeave = () => {
    heroRawRotateX.set(0);
    heroRawRotateY.set(0);
  };

  // Hero Video Backdrop Controls (supports dynamic video, pasted .mp4 URL, or local file upload)
  const [heroMuted, setHeroMuted] = useState(true);
  const [heroVideoError, setHeroVideoError] = useState(false);
  const [heroVideoPanelOpen, setHeroVideoPanelOpen] = useState(false);
  const [customHeroVideoInput, setCustomHeroVideoInput] = useState("");
  const [customHeroVideoUrl, setCustomHeroVideoUrl] = useState("");
  const [uploadedHeroBlobUrl, setUploadedHeroBlobUrl] = useState("");

  useEffect(() => {
    return () => {
      if (uploadedHeroBlobUrl) {
        URL.revokeObjectURL(uploadedHeroBlobUrl);
      }
    };
  }, [uploadedHeroBlobUrl]);

  const handleLanguageChange = (nextLang: PublicLanguage) => {
    setLanguage(nextLang);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage failures (e.g. private browsing restrictions)
    }
  };

  useEffect(() => {
    const previousLang = document.documentElement.lang;
    document.documentElement.lang = language;
    return () => {
      document.documentElement.lang = previousLang || "en";
    };
  }, [language]);

  // Public Wedding Fetch State (when :slug route param is present)
  const [publicFetchState, setPublicFetchState] = useState<{
    slug: string;
    wedding: WeddingData | null;
    notFound: boolean;
  } | null>(null);

  useEffect(() => {
    if (!slug) return;

    const controller = new AbortController();

    fetch(`${API_BASE}/public/weddings/${encodeURIComponent(slug)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          setPublicFetchState({
            slug,
            wedding: null,
            notFound: res.status === 404 || res.status === 403,
          });
          return;
        }
        const data = await res.json();
        setPublicFetchState({
          slug,
          wedding: data?.wedding || null,
          notFound: !data?.wedding,
        });
      })
      .catch((err) => {
        if ((err as Error)?.name !== "AbortError") {
          setPublicFetchState({ slug, wedding: null, notFound: false });
        }
      });

    return () => controller.abort();
  }, [slug]);

  const publicWedding =
    slug && publicFetchState?.slug === slug ? publicFetchState.wedding : null;
  const publicWeddingLoading = Boolean(slug && publicFetchState?.slug !== slug);
  const publicWeddingNotFound = Boolean(
    slug && publicFetchState?.slug === slug && publicFetchState.notFound
  );

  // Determine active wedding data or royal default
  const matchedWedding = slug
    ? weddings.find((w) => w.slug?.toLowerCase() === slug.toLowerCase())
    : weddings[0];
  const activeWedding = publicWedding || matchedWedding;

  const rawCoupleName = coupleNameProp?.trim() || activeWedding?.coupleName?.trim() || "";
  const coupleParts = rawCoupleName
    ? rawCoupleName.split(/\s*(?:&|and|\+|आणि|व)\s*/i).filter(Boolean)
    : [];

  const bride = activeWedding?.brideName || coupleParts[0] || t.defaultBride;
  const groom =
    activeWedding?.groomName ||
    coupleParts[1] ||
    (coupleParts.length === 1 ? "" : t.defaultGroom);
  const coupleDisplayTitle = groom ? `${bride} & ${groom}` : bride;

  const rawWeddingDate = weddingDateProp || activeWedding?.weddingDate || "2026-12-19";
  const weddingDateStr = rawWeddingDate.includes("T")
    ? rawWeddingDate.split("T")[0]
    : rawWeddingDate;

  const activeVenueLabel =
    venueProp?.trim() ||
    activeWedding?.venueName?.trim() ||
    activeWedding?.venue?.trim() ||
    activeWedding?.venueAddress?.trim() ||
    activeWedding?.venueLocation?.trim() ||
    t.hero.venueLocation;

  const heroImageSrc =
    activeWedding?.coverImage?.trim() || PUBLIC_WEDDING_MEDIA.hero.coupleImage;

  const activeEvents =
    eventsProp && eventsProp.length > 0
      ? eventsProp
      : activeWedding?.events && activeWedding.events.length > 0
        ? activeWedding.events
        : [];

  // Normalize dynamic images if provided, else use curated pre-wedding gallery
  const rawDynamicImages =
    imagesProp && imagesProp.length > 0
      ? imagesProp
      : activeWedding?.images && activeWedding.images.length > 0
        ? activeWedding.images
        : null;

  const resolvedPreWeddingGallery = rawDynamicImages
    ? rawDynamicImages
        .map((img, idx) => {
          if (typeof img === "string") {
            const trimmed = img.trim();
            if (!trimmed) return null;
            const fallbackAsset =
              PUBLIC_WEDDING_MEDIA.preWeddingGallery[
                idx % PUBLIC_WEDDING_MEDIA.preWeddingGallery.length
              ];
            return {
              id: `dynamic-photo-${idx}`,
              src: trimmed,
              fallbackSrc: fallbackAsset?.src,
              aspect: fallbackAsset?.aspect || ("landscape" as const),
              objectPosition: fallbackAsset?.objectPosition || "center center",
              width: fallbackAsset?.width || 1200,
              height: fallbackAsset?.height || 896,
              title: t.gallery.title,
              subtitle: t.gallery.tag,
              alt: `${coupleDisplayTitle} — ${t.gallery.tag}`,
            };
          }
          const src = (img.src || img.url || "").trim();
          if (!src) return null;
          const fallbackAsset =
            PUBLIC_WEDDING_MEDIA.preWeddingGallery[
              idx % PUBLIC_WEDDING_MEDIA.preWeddingGallery.length
            ];
          const copy = img.id ? t.gallery.items[img.id] : undefined;
          return {
            id: img.id || `dynamic-photo-${idx}`,
            src,
            fallbackSrc: img.fallbackSrc || fallbackAsset?.src,
            aspect: img.aspect || fallbackAsset?.aspect || ("landscape" as const),
            objectPosition: img.objectPosition || fallbackAsset?.objectPosition || "center center",
            width: img.width || fallbackAsset?.width || 1200,
            height: img.height || fallbackAsset?.height || 896,
            title: img.title || copy?.title || t.gallery.title,
            subtitle: img.subtitle || copy?.subtitle || t.gallery.tag,
            alt: img.alt || copy?.alt || `${coupleDisplayTitle} — ${t.gallery.tag}`,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
    : PUBLIC_WEDDING_MEDIA.preWeddingGallery.map((asset) => {
        const copy = t.gallery.items[asset.id];
        return {
          ...asset,
          title: copy?.title || "",
          subtitle: copy?.subtitle || "",
          alt: copy?.alt || "",
        };
      });

  // Normalize dynamic videos (or fall back cleanly if empty)
  const rawDynamicVideos =
    videosProp && videosProp.length > 0
      ? videosProp
      : activeWedding?.videos && activeWedding.videos.length > 0
        ? activeWedding.videos
        : activeWedding?.videoUrl !== undefined
          ? activeWedding.videoUrl
            ? [{ src: activeWedding.videoUrl, type: "video/mp4" }]
            : []
          : PUBLIC_WEDDING_MEDIA.film.sources;

  const resolvedVideoSources = rawDynamicVideos
    .map((v) => {
      if (typeof v === "string") {
        const trimmed = v.trim();
        if (!trimmed) return null;
        return {
          src: trimmed,
          type: trimmed.endsWith(".webm") ? "video/webm" : "video/mp4",
          poster: undefined,
        };
      }
      const videoObj = v as DynamicVideoInput;
      const src = (videoObj.src || videoObj.url || "").trim();
      if (!src) return null;
      return {
        src,
        type: videoObj.type || (src.endsWith(".webm") ? "video/webm" : "video/mp4"),
        poster: videoObj.poster?.trim() || undefined,
      };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);

  const resolvedVideoPoster =
    activeWedding?.videoPoster?.trim() ||
    resolvedVideoSources.find((v) => v.poster)?.poster ||
    PUBLIC_WEDDING_MEDIA.film.poster;

  const customIntroUrl = (introVideoUrlProp || activeWedding?.introVideoUrl || "").trim();
  const activeHeroVideoSrc = (
    uploadedHeroBlobUrl ||
    customHeroVideoUrl ||
    customIntroUrl ||
    resolvedVideoSources[0]?.src ||
    ""
  ).trim();
  const showHeroVideo = Boolean(activeHeroVideoSrc) && !heroVideoError;

  const handleApplyHeroVideoUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const nextUrl = customHeroVideoInput.trim();
    if (!nextUrl) return;
    if (uploadedHeroBlobUrl) {
      URL.revokeObjectURL(uploadedHeroBlobUrl);
      setUploadedHeroBlobUrl("");
    }
    setHeroVideoError(false);
    setCustomHeroVideoUrl(nextUrl);
    setHeroVideoPanelOpen(false);
  };

  const handleUploadHeroVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (uploadedHeroBlobUrl) {
      URL.revokeObjectURL(uploadedHeroBlobUrl);
    }
    const blobUrl = URL.createObjectURL(file);
    setHeroVideoError(false);
    setCustomHeroVideoUrl("");
    setCustomHeroVideoInput("");
    setUploadedHeroBlobUrl(blobUrl);
    setHeroVideoPanelOpen(false);
  };

  const handleResetHeroVideo = () => {
    if (uploadedHeroBlobUrl) {
      URL.revokeObjectURL(uploadedHeroBlobUrl);
    }
    setUploadedHeroBlobUrl("");
    setCustomHeroVideoUrl("");
    setCustomHeroVideoInput("");
    setHeroVideoError(false);
    setHeroVideoPanelOpen(false);
  };

  const toggleHeroVideoMute = () => {
    const nextMuted = !heroMuted;
    setHeroMuted(nextMuted);
    if (heroVideoRef.current) {
      heroVideoRef.current.muted = nextMuted;
    }
  };

  // Formatted date string (and optional multi-day range) for hero
  const formattedDate = new Date(`${weddingDateStr}T12:00:00`).toLocaleDateString(
    language === "mr" ? "mr-IN" : "en-US",
    {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }
  );
  const rawEndDate = activeWedding?.weddingEndDate
    ? activeWedding.weddingEndDate.includes("T")
      ? activeWedding.weddingEndDate.split("T")[0]
      : activeWedding.weddingEndDate
    : "";
  const formattedEndDate =
    rawEndDate && rawEndDate !== weddingDateStr
      ? new Date(`${rawEndDate}T12:00:00`).toLocaleDateString(
          language === "mr" ? "mr-IN" : "en-US",
          { month: "long", day: "numeric", year: "numeric" }
        )
      : "";
  const displayDateLabel = formattedEndDate
    ? `${formattedDate} — ${formattedEndDate}`
    : formattedDate;

  // Calculate live countdown timer
  const calculateTimeLeft = useCallback((): TimeLeft => {
    const target = new Date(`${weddingDateStr}T17:00:00`).getTime();
    const now = new Date().getTime();
    const difference = target - now;

    if (difference <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    }

    return {
      days: Math.floor(difference / (1000 * 60 * 60 * 24)),
      hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((difference / 1000 / 60) % 60),
      seconds: Math.floor((difference / 1000) % 60),
    };
  }, [weddingDateStr]);

  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => calculateTimeLeft());
  const [navScrolled, setNavScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Lightbox State (derives items from active language so toggling EN/MR updates captions live)
  const [lightboxSource, setLightboxSource] = useState<
    | { kind: "prewedding" }
    | { kind: "couple" }
    | { kind: "ceremony"; key: CeremonyKey }
    | null
  >(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const lightboxItems: LightboxPhotoItem[] = !lightboxSource
    ? []
    : lightboxSource.kind === "couple"
      ? [
          {
            id: "couple-portrait",
            src: heroImageSrc,
            fallbackSrc: PUBLIC_WEDDING_MEDIA.hero.fallbackImage,
            title: coupleDisplayTitle,
            subtitle: `${formattedDate} • ${activeVenueLabel}`,
            alt: t.hero.coupleImageAlt,
            collectionLabel: t.story.tag,
          },
        ]
      : lightboxSource.kind === "prewedding"
        ? resolvedPreWeddingGallery.map((item) => ({
            id: item.id,
            src: item.src,
            fallbackSrc: item.fallbackSrc,
            title: item.title,
            subtitle: item.subtitle,
            alt: item.alt,
            collectionLabel: t.gallery.tag,
          }))
        : PUBLIC_WEDDING_MEDIA.ceremonies[lightboxSource.key].map(
            (asset: MediaPhotoAsset) => {
              const ceremonyTrans = t.ceremonies.sections[lightboxSource.key];
              const copy = ceremonyTrans.photos[asset.id];
              return {
                id: asset.id,
                src: asset.src,
                fallbackSrc: asset.fallbackSrc,
                title: copy?.title || ceremonyTrans.title,
                subtitle: copy?.subtitle || ceremonyTrans.venue,
                alt: copy?.alt || ceremonyTrans.title,
                collectionLabel: ceremonyTrans.badge,
              };
            }
          );

  // Cinematic Video Player State
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoShellRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [videoProgress, setVideoProgress] = useState(0);
  const [hasStartedVideo, setHasStartedVideo] = useState(false);
  const [hasVideoError, setHasVideoError] = useState(false);
  const hasPlayableVideo = resolvedVideoSources.length > 0 && !hasVideoError;

  // RSVP Form State
  const [rsvpFullName, setRsvpFullName] = useState("");
  const [rsvpEmail, setRsvpEmail] = useState("");
  const [rsvpPhone, setRsvpPhone] = useState("");
  const [rsvpAttending, setRsvpAttending] = useState<"YES" | "NO">("YES");
  const [rsvpGuestsCount, setRsvpGuestsCount] = useState("2");
  const [rsvpDietary, setRsvpDietary] = useState("Vegetarian");
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpError, setRsvpError] = useState("");
  const [rsvpSubmitted, setRsvpSubmitted] = useState(false);
  const [rsvpSubmitMode, setRsvpSubmitMode] = useState<"api" | "fallback">("api");

  // Update countdown every second
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, [calculateTimeLeft]);

  // Navbar scroll background change
  useEffect(() => {
    const handleScroll = () => {
      setNavScrolled(window.scrollY > 40);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Scroll Reveal Observer for smooth entrance animations (re-runs on data fetch & language switch)
  useEffect(() => {
    const revealEls = Array.from(
      document.querySelectorAll<HTMLElement>(".pwh-reveal:not(.is-visible)")
    );
    if (revealEls.length === 0) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const revealInView = () => {
      revealEls.forEach((el) => {
        if (el.classList.contains("is-visible")) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight + 140) {
          el.classList.add("is-visible");
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "120px 0px 120px 0px" }
    );

    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight + 140) {
        el.classList.add("is-visible");
      } else {
        observer.observe(el);
      }
    });

    window.addEventListener("scroll", revealInView, { passive: true });
    const fallbackTimer = window.setTimeout(revealInView, 500);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", revealInView);
      window.clearTimeout(fallbackTimer);
    };
  }, [publicFetchState, language, activeEvents.length, weddings.length]);

  // Lightbox keyboard navigation & body scroll lock
  useEffect(() => {
    if (lightboxIndex === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
        setLightboxSource(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % lightboxItems.length
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + lightboxItems.length) % lightboxItems.length
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxIndex, lightboxItems.length]);

  const handleNavScroll = (id: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  const closeLightbox = () => {
    setLightboxIndex(null);
    setLightboxSource(null);
  };

  const openCoupleLightbox = () => {
    setLightboxSource({ kind: "couple" });
    setLightboxIndex(0);
  };

  // Build localized lightbox items for Pre-Wedding Gallery or any Ceremony
  const openPreWeddingLightbox = (startIdx: number) => {
    setLightboxSource({ kind: "prewedding" });
    setLightboxIndex(startIdx);
  };

  const openCeremonyLightbox = (ceremonyKey: CeremonyKey, startIdx: number) => {
    setLightboxSource({ kind: "ceremony", key: ceremonyKey });
    setLightboxIndex(startIdx);
  };

  // Video Player Controls
  const toggleVideoPlay = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      try {
        await video.play();
        setIsPlaying(true);
        setHasStartedVideo(true);
      } catch {
        // Fallback if autoplay policy blocks unmuted playback
        video.muted = true;
        setIsMuted(true);
        await video.play().catch(() => {});
        setIsPlaying(!video.paused);
        setHasStartedVideo(true);
      }
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const toggleVideoMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const replayVideo = async () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    setVideoProgress(0);
    await video.play().catch(() => {});
    setIsPlaying(!video.paused);
    setHasStartedVideo(true);
  };

  const handleVideoFullscreen = () => {
    const target = videoShellRef.current || videoRef.current;
    if (!target) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      target.requestFullscreen?.().catch(() => {});
    }
  };

  const handleVideoSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    const pct = Number(e.target.value);
    video.currentTime = (pct / 100) * video.duration;
    setVideoProgress(pct);
  };

  const saveRsvpOfflineBackup = (payload: Record<string, unknown>) => {
    try {
      const parsed = JSON.parse(localStorage.getItem("aura_public_rsvps") || "[]");
      const existingRsvps = Array.isArray(parsed) ? parsed : [];
      existingRsvps.push(payload);
      localStorage.setItem("aura_public_rsvps", JSON.stringify(existingRsvps));
    } catch {
      // Ignore storage failures in restricted browsing modes
    }
  };

  const getRsvpServerErrorMessage = (status: number, serverMessage: unknown): string => {
    const cleanServerMessage =
      typeof serverMessage === "string" && serverMessage.trim() ? serverMessage.trim() : "";

    if (status === 403) {
      return cleanServerMessage || "RSVPs are currently restricted or closed for this wedding.";
    }
    if (status === 404) {
      return "This wedding celebration could not be found or is no longer accepting RSVPs.";
    }
    if (status === 429) {
      return cleanServerMessage || "Too many RSVP attempts. Please wait a moment and try again.";
    }
    if (status >= 500) {
      return "We could not submit your RSVP right now due to a temporary server issue. Please try again shortly.";
    }
    return cleanServerMessage || t.rsvp.errorFallback;
  };

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpFullName.trim() || rsvpSubmitting) return;

    setRsvpError("");
    setRsvpSubmitting(true);

    const rsvpPayload = {
      fullName: rsvpFullName.trim(),
      email: rsvpEmail.trim(),
      phone: rsvpPhone.trim(),
      attending: rsvpAttending,
      guestsCount: Number(rsvpGuestsCount) || 1,
      dietary: rsvpDietary,
      message: rsvpMessage.trim(),
      submittedAt: new Date().toISOString(),
    };

    const targetSlug = slug || activeWedding?.slug;

    if (!targetSlug) {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        saveRsvpOfflineBackup(rsvpPayload);
        setRsvpSubmitMode("fallback");
        setRsvpSubmitted(true);
      } else {
        setRsvpError("Please open a specific wedding invitation link to submit your RSVP.");
      }
      setRsvpSubmitting(false);
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/public/weddings/${encodeURIComponent(targetSlug)}/rsvp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(rsvpPayload),
        }
      );

      if (res.ok) {
        setRsvpSubmitMode("api");
        setRsvpSubmitted(true);
        return;
      }

      const data = await res.json().catch(() => ({}));
      setRsvpError(getRsvpServerErrorMessage(res.status, data?.message));
    } catch {
      // Genuine network/offline error before an HTTP response was received -> save offline backup
      saveRsvpOfflineBackup({ ...rsvpPayload, targetSlug });
      setRsvpSubmitMode("fallback");
      setRsvpSubmitted(true);
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const activeLightboxItem =
    lightboxIndex !== null ? lightboxItems[lightboxIndex] : null;

  const eventWithPhoto = activeEvents.find((ev) => Boolean(ev.imageUrl?.trim()));
  const deckImages: [DeckCardImage, DeckCardImage, DeckCardImage, DeckCardImage] = [
    {
      src: heroImageSrc,
      fallbackSrc: PUBLIC_WEDDING_MEDIA.hero.fallbackImage,
      alt: t.hero.coupleImageAlt,
    },
    {
      src: resolvedPreWeddingGallery[0]?.src || heroImageSrc,
      fallbackSrc:
        resolvedPreWeddingGallery[0]?.fallbackSrc || PUBLIC_WEDDING_MEDIA.hero.fallbackImage,
      alt: resolvedPreWeddingGallery[0]?.alt || t.hero.coupleImageAlt,
    },
    {
      src: resolvedPreWeddingGallery[1]?.src || resolvedPreWeddingGallery[0]?.src || heroImageSrc,
      fallbackSrc:
        resolvedPreWeddingGallery[1]?.fallbackSrc || PUBLIC_WEDDING_MEDIA.hero.fallbackImage,
      alt: resolvedPreWeddingGallery[1]?.alt || t.story.title,
    },
    {
      src:
        eventWithPhoto?.imageUrl?.trim() ||
        resolvedPreWeddingGallery[2]?.src ||
        PUBLIC_WEDDING_MEDIA.ceremonies.wedding[0].src,
      fallbackSrc:
        resolvedPreWeddingGallery[2]?.fallbackSrc ||
        PUBLIC_WEDDING_MEDIA.ceremonies.wedding[0].fallbackSrc ||
        PUBLIC_WEDDING_MEDIA.hero.fallbackImage,
      alt:
        eventWithPhoto?.name ||
        resolvedPreWeddingGallery[2]?.alt ||
        t.ceremonies.sections.wedding.title,
    },
  ];
  const dynamicCeremonyLabels =
    activeEvents.length > 0
      ? activeEvents.slice(0, 3).map((ev) => ev.name)
      : undefined;

  const rootThemeStyle: React.CSSProperties = {
    ...(activeWedding?.primaryColor ? { ["--plum-darkest" as string]: activeWedding.primaryColor } : {}),
    ...(activeWedding?.secondaryColor ? { ["--gold-primary" as string]: activeWedding.secondaryColor } : {}),
    ...(activeWedding?.fontFamily ? { fontFamily: `${activeWedding.fontFamily}, serif` } : {}),
  };

  return (
    <div
      className="pwh-root"
      data-lang={language}
      data-theme={activeWedding?.theme || "ROYAL_MARATHI"}
      style={rootThemeStyle}
    >
      {/* ==================== FLOATING 3D MARIGOLD & ROSE PETALS ==================== */}
      <Floating3DPetals />

      {/* ==================== ELEGANT FLOATING NAVIGATION ==================== */}
      <header className={`pwh-navbar ${navScrolled ? "scrolled" : ""}`}>
        <div className="pwh-nav-brand" onClick={() => handleNavScroll("home")}>
          <div className="pwh-brand-crest" aria-hidden="true">
            {activeWedding?.logoUrl ? (
              <img
                src={activeWedding.logoUrl}
                alt={coupleDisplayTitle}
                style={{ width: 26, height: 26, borderRadius: "50%", objectFit: "cover" }}
              />
            ) : (
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="9" cy="12" r="5" />
                <circle cx="15" cy="12" r="5" />
                <path
                  d="M12 4.5 L12.8 6.5 L15 7.2 L13.2 8.8 L13.8 11 L12 9.8 L10.2 11 L10.8 8.8 L9 7.2 L11.2 6.5 Z"
                  fill="#DFC27E"
                  stroke="none"
                />
              </svg>
            )}
          </div>
          <div className="pwh-brand-text">
            <span className="pwh-brand-monogram">
              {groom ? `${bride.charAt(0)} & ${groom.charAt(0)}` : bride.charAt(0)}
            </span>
            <span className="pwh-brand-subtitle">{t.nav.brandSubtitle}</span>
          </div>
        </div>

        {/* Desktop Nav Links */}
        <nav aria-label="Primary">
          <ul className="pwh-nav-links">
            <li>
              <button
                type="button"
                className="pwh-nav-link"
                onClick={() => handleNavScroll("story")}
              >
                {t.nav.ourStory}
              </button>
            </li>
            <li>
              <button
                type="button"
                className="pwh-nav-link"
                onClick={() => handleNavScroll("gallery")}
              >
                {t.nav.gallery}
              </button>
            </li>
            <li>
              <button
                type="button"
                className="pwh-nav-link"
                onClick={() => handleNavScroll("ceremonies")}
              >
                {t.nav.ceremonies}
              </button>
            </li>
            <li>
              <button
                type="button"
                className="pwh-nav-link"
                onClick={() => handleNavScroll("film")}
              >
                {t.nav.film}
              </button>
            </li>
            <li>
              <button
                type="button"
                className="pwh-nav-link"
                onClick={() => handleNavScroll("itinerary")}
              >
                {t.nav.schedule}
              </button>
            </li>
            <li>
              <button
                type="button"
                className="pwh-nav-link"
                onClick={() => handleNavScroll("venue")}
              >
                {t.nav.venue}
              </button>
            </li>
          </ul>
        </nav>

        {/* Right CTA Actions */}
        <div className="pwh-nav-actions">
          <div
            className="pwh-lang-switcher"
            role="group"
            aria-label={t.nav.languageGroupLabel}
          >
            <button
              type="button"
              className={`pwh-lang-btn ${language === "en" ? "active" : ""}`}
              aria-pressed={language === "en"}
              onClick={() => handleLanguageChange("en")}
            >
              English
            </button>
            <button
              type="button"
              className={`pwh-lang-btn ${language === "mr" ? "active" : ""}`}
              aria-pressed={language === "mr"}
              onClick={() => handleLanguageChange("mr")}
            >
              मराठी
            </button>
          </div>

          <button
            type="button"
            className="pwh-btn-rsvp-nav"
            onClick={() => handleNavScroll("rsvp")}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>{t.nav.rsvpCta}</span>
          </button>

          {token ? (
            <button
              type="button"
              className="pwh-btn-portal-nav"
              onClick={() => navigate("/dashboard")}
              title={t.nav.dashboardTitle}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
              </svg>
              <span>{t.nav.dashboard}</span>
            </button>
          ) : (
            <button
              type="button"
              className="pwh-btn-portal-nav"
              onClick={() => navigate("/login")}
              title={t.nav.signInTitle}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <polyline points="10 17 15 12 10 7" />
                <line x1="15" y1="12" x2="3" y2="12" />
              </svg>
              <span>{t.nav.signIn}</span>
            </button>
          )}

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            className="pwh-mobile-toggle"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={t.nav.mobileToggleLabel}
          >
            {mobileMenuOpen ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {/* Mobile Nav Drawer */}
      <div className={`pwh-mobile-drawer ${mobileMenuOpen ? "open" : ""}`}>
        <button
          type="button"
          className="pwh-mobile-nav-link"
          onClick={() => handleNavScroll("story")}
        >
          {t.nav.ourStory}
        </button>
        <button
          type="button"
          className="pwh-mobile-nav-link"
          onClick={() => handleNavScroll("gallery")}
        >
          {t.nav.gallery}
        </button>
        <button
          type="button"
          className="pwh-mobile-nav-link"
          onClick={() => handleNavScroll("ceremonies")}
        >
          {t.nav.ceremonies}
        </button>
        <button
          type="button"
          className="pwh-mobile-nav-link"
          onClick={() => handleNavScroll("film")}
        >
          {t.nav.film}
        </button>
        <button
          type="button"
          className="pwh-mobile-nav-link"
          onClick={() => handleNavScroll("itinerary")}
        >
          {t.nav.schedule}
        </button>
        <button
          type="button"
          className="pwh-mobile-nav-link"
          onClick={() => handleNavScroll("venue")}
        >
          {t.nav.venue}
        </button>
        <button
          type="button"
          className="pwh-mobile-nav-link"
          onClick={() => handleNavScroll("rsvp")}
        >
          {t.nav.mobileRsvpConfirm}
        </button>
        <div className="pwh-mobile-actions">
          <button
            type="button"
            className="pwh-btn-rsvp-nav"
            style={{ width: "100%", justifyContent: "center" }}
            onClick={() => handleNavScroll("rsvp")}
          >
            {t.nav.mobileRsvpNow}
          </button>
          {token ? (
            <button
              type="button"
              className="pwh-btn-portal-nav"
              style={{ width: "100%", justifyContent: "center" }}
              onClick={() => {
                setMobileMenuOpen(false);
                navigate("/dashboard");
              }}
            >
              {t.nav.mobileOpenDashboard}
            </button>
          ) : (
            <button
              type="button"
              className="pwh-btn-portal-nav"
              style={{ width: "100%", justifyContent: "center" }}
              onClick={() => {
                setMobileMenuOpen(false);
                navigate("/login");
              }}
            >
              {t.nav.mobileOrganizerSignIn}
            </button>
          )}
        </div>
      </div>

      {/* ==================== FULL-SCREEN 3D VIDEO & PARALLAX HERO SECTION ==================== */}
      <section
        id="home"
        ref={heroRef}
        className="pwh-hero"
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={handleHeroMouseLeave}
      >
        <motion.div
          className="pwh-hero-media"
          aria-hidden="true"
          style={{
            y: heroBgY,
            scale: heroBgScale,
            rotateX: heroTiltX,
            rotateY: heroTiltY,
            transformPerspective: 1200,
          }}
        >
          {showHeroVideo ? (
            <video
              key={activeHeroVideoSrc}
              ref={heroVideoRef}
              className="pwh-hero-bg-video"
              src={activeHeroVideoSrc}
              poster={heroImageSrc}
              autoPlay
              loop
              muted={heroMuted}
              playsInline
              preload="auto"
              onError={() => setHeroVideoError(true)}
            />
          ) : (
            <LuxuryPhoto
              src={heroImageSrc}
              fallbackSrc={PUBLIC_WEDDING_MEDIA.hero.fallbackImage}
              alt={t.hero.coupleImageAlt}
              width={PUBLIC_WEDDING_MEDIA.hero.width}
              height={PUBLIC_WEDDING_MEDIA.hero.height}
              objectPosition="center 32%"
              className="pwh-hero-bg-img"
              priority
            />
          )}
          <div className="pwh-hero-scrim" />
        </motion.div>

        {/* Subtle Golden Bokeh & Burgundy Depth Orbs */}
        <div className="pwh-hero-bokeh" aria-hidden="true">
          <span className="pwh-bokeh pwh-bokeh-1" />
          <span className="pwh-bokeh pwh-bokeh-2" />
          <span className="pwh-bokeh pwh-bokeh-3" />
        </div>

        {/* Subtle Festive Marigold Toran & Floating Petals */}
        <div className="pwh-hero-toran" aria-hidden="true">
          <svg viewBox="0 0 1200 44" preserveAspectRatio="none">
            <path
              d="M0,4 Q150,42 300,6 Q450,42 600,6 Q750,42 900,6 Q1050,42 1200,4"
              fill="none"
              stroke="rgba(229, 193, 88, 0.5)"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
            <circle cx="150" cy="24" r="4" fill="#E5C158" opacity="0.75" />
            <circle cx="300" cy="7" r="3" fill="#C59B27" opacity="0.65" />
            <circle cx="450" cy="24" r="4" fill="#E5C158" opacity="0.75" />
            <circle cx="600" cy="7" r="4.5" fill="#E5C158" opacity="0.9" />
            <circle cx="750" cy="24" r="4" fill="#E5C158" opacity="0.75" />
            <circle cx="900" cy="7" r="3" fill="#C59B27" opacity="0.65" />
            <circle cx="1050" cy="24" r="4" fill="#E5C158" opacity="0.75" />
          </svg>
        </div>

        <div className="pwh-floating-petals" aria-hidden="true">
          <span className="pwh-petal pwh-petal-1" />
          <span className="pwh-petal pwh-petal-2" />
          <span className="pwh-petal pwh-petal-3" />
          <span className="pwh-petal pwh-petal-4" />
          <span className="pwh-petal pwh-petal-5" />
          <span className="pwh-petal pwh-petal-6" />
        </div>

        <motion.div className="pwh-hero-content" style={{ y: heroContentY }}>
          {/* Royal Crest Emblem */}
          <div className="pwh-hero-crest" aria-hidden="true">
            <svg
              width="34"
              height="34"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="9" cy="12" r="5" />
              <circle cx="15" cy="12" r="5" />
              <path
                d="M12 4.5 L12.8 6.5 L15 7.2 L13.2 8.8 L13.8 11 L12 9.8 L10.2 11 L10.8 8.8 L9 7.2 L11.2 6.5 Z"
                fill="#F2B441"
                stroke="none"
              />
            </svg>
          </div>

          <div className="pwh-hero-pill">
            <span>{t.hero.pill}</span>
          </div>

          {publicWeddingLoading && (
            <div className="pwh-hero-status-note" role="status">
              {t.hero.loadingDetails}
            </div>
          )}

          {!publicWeddingLoading && publicWeddingNotFound && (
            <div className="pwh-hero-status-note" role="status">
              {t.hero.notFoundNotice}
            </div>
          )}

          <p className="pwh-hero-invite-lead">{t.hero.inviteLead}</p>

          <h1 className="pwh-couple-names">
            <span>{bride}</span>
            {groom && (
              <>
                <span className="pwh-ampersand">&amp;</span>
                <span>{groom}</span>
              </>
            )}
          </h1>

          <div className="pwh-hero-meta">
            <div className="pwh-meta-item">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span>{displayDateLabel}</span>
            </div>
            <span className="pwh-meta-bullet">•</span>
            <div className="pwh-meta-item">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>{activeVenueLabel}</span>
            </div>
          </div>

          {/* ==================== LIVE COUNTDOWN TIMER ==================== */}
          <Tilt3D className="pwh-countdown-tilt" maxTilt={3.5}>
            <div className="pwh-countdown-card-wrapper">
              <div className="pwh-countdown-title">{t.hero.countdownTitle}</div>
              <div className="pwh-countdown-grid">
                <div className="pwh-countdown-box">
                  <span className="pwh-countdown-num">{String(timeLeft.days).padStart(2, "0")}</span>
                  <span className="pwh-countdown-label">{t.hero.days}</span>
                </div>
                <div className="pwh-countdown-box">
                  <span className="pwh-countdown-num">{String(timeLeft.hours).padStart(2, "0")}</span>
                  <span className="pwh-countdown-label">{t.hero.hours}</span>
                </div>
                <div className="pwh-countdown-box">
                  <span className="pwh-countdown-num">{String(timeLeft.minutes).padStart(2, "0")}</span>
                  <span className="pwh-countdown-label">{t.hero.minutes}</span>
                </div>
                <div className="pwh-countdown-box">
                  <span className="pwh-countdown-num">{String(timeLeft.seconds).padStart(2, "0")}</span>
                  <span className="pwh-countdown-label">{t.hero.seconds}</span>
                </div>
              </div>
            </div>
          </Tilt3D>

          {/* Hero CTAs */}
          <div className="pwh-hero-buttons">
            <button
              type="button"
              className="pwh-btn-primary"
              onClick={() => handleNavScroll("rsvp")}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              <span>{t.hero.ctaRsvp}</span>
            </button>
            <button
              type="button"
              className="pwh-btn-secondary"
              onClick={() => handleNavScroll("film")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="6 4 20 12 6 20 6 4" />
              </svg>
              <span>{t.hero.ctaFilm}</span>
            </button>
            <button
              type="button"
              className="pwh-btn-secondary"
              onClick={() => handleNavScroll("itinerary")}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span>{t.hero.ctaItinerary}</span>
            </button>
          </div>
        </motion.div>

        {/* Subtle Hero Video Backdrop Controls (Mute/Unmute + Live Custom MP4/Upload Tester) */}
        <div className="pwh-hero-media-bar">
          {showHeroVideo ? (
            <button
              type="button"
              className="pwh-hero-media-btn"
              onClick={toggleHeroVideoMute}
              aria-label={heroMuted ? t.heroVideo.unmuteLabel : t.heroVideo.muteLabel}
              title={heroMuted ? t.heroVideo.unmuteLabel : t.heroVideo.muteLabel}
            >
              {heroMuted ? (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
              )}
            </button>
          ) : (
            <span className="pwh-hero-media-badge">{t.heroVideo.fallbackBadge}</span>
          )}

          <button
            type="button"
            className="pwh-hero-media-btn pwh-hero-media-pill"
            onClick={() => setHeroVideoPanelOpen((prev) => !prev)}
            aria-expanded={heroVideoPanelOpen}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="23 7 16 12 23 17 23 7" />
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
            </svg>
            <span>{t.heroVideo.customizeToggle}</span>
          </button>

          {heroVideoPanelOpen && (
            <div className="pwh-hero-video-popover">
              <form className="pwh-hero-video-url-row" onSubmit={handleApplyHeroVideoUrl}>
                <input
                  type="url"
                  className="pwh-hero-video-input"
                  placeholder={t.heroVideo.urlPlaceholder}
                  value={customHeroVideoInput}
                  onChange={(e) => setCustomHeroVideoInput(e.target.value)}
                />
                <button type="submit" className="pwh-hero-video-apply">
                  {t.heroVideo.applyUrlCta}
                </button>
              </form>
              <div className="pwh-hero-video-actions">
                <label className="pwh-hero-video-upload">
                  <span>{t.heroVideo.uploadLabel}</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/*"
                    onChange={handleUploadHeroVideoFile}
                    hidden
                  />
                </label>
                {(customHeroVideoUrl || uploadedHeroBlobUrl || heroVideoError) && (
                  <button
                    type="button"
                    className="pwh-hero-video-reset"
                    onClick={handleResetHeroVideo}
                  >
                    {t.heroVideo.resetCta}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ==================== ROMANTIC QUOTE BANNER ==================== */}
      <section className="pwh-quote-banner pwh-reveal">
        <div className="pwh-quote-mandala" aria-hidden="true">
          <svg width="54" height="54" viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" />
            <circle cx="32" cy="32" r="18" stroke="currentColor" strokeWidth="1" opacity="0.7" />
            <path d="M32 6 L36 26 L56 32 L36 38 L32 58 L28 38 L8 32 L28 26 Z" fill="currentColor" opacity="0.16" />
          </svg>
        </div>
        <p className="pwh-quote-text">{t.quote.text}</p>
        <span className="pwh-quote-sub">{t.quote.sub}</span>
      </section>

      {/* ==================== ONE-BY-ONE MARATHI INVITATION & PHOTO CARD DECK ==================== */}
      <InvitationCardDeck
        language={language}
        copy={t.cardDeck}
        coupleTitle={coupleDisplayTitle}
        weddingDateLabel={formattedDate}
        venueLabel={activeVenueLabel}
        images={deckImages}
        dynamicCeremonyLabels={dynamicCeremonyLabels}
        onPreviewPhoto={(idx) => {
          if (idx === 0) {
            openCoupleLightbox();
          } else {
            openPreWeddingLightbox(Math.min(idx - 1, resolvedPreWeddingGallery.length - 1));
          }
        }}
      />

      {/* ==================== OUR LOVE STORY & 3D COUPLE SHOWCASE ==================== */}
      <section id="story" className="pwh-section">
        <div className="pwh-section-header pwh-reveal">
          <span className="pwh-section-tag">{t.story.tag}</span>
          <h2 className="pwh-section-title">{t.story.title}</h2>
          <div className="pwh-section-divider" />
        </div>

        {/* Framed 3D Couple Portrait Showcase */}
        <Tilt3D className="pwh-couple-showcase-tilt pwh-reveal" maxTilt={4.5}>
          <div className="pwh-couple-showcase">
            <button
              type="button"
              className="pwh-couple-frame-btn"
              onClick={openCoupleLightbox}
              aria-label={`${coupleDisplayTitle} — ${t.story.showcaseCta}`}
            >
              <div className="pwh-couple-frame-inner">
                <LuxuryPhoto
                  src={heroImageSrc}
                  fallbackSrc={PUBLIC_WEDDING_MEDIA.hero.fallbackImage}
                  alt={t.hero.coupleImageAlt}
                  width={PUBLIC_WEDDING_MEDIA.hero.width}
                  height={PUBLIC_WEDDING_MEDIA.hero.height}
                  objectPosition="center 28%"
                  className="pwh-photo-cover"
                />
                <span className="pwh-zoom-chip pwh-couple-zoom-chip">
                  <span>{t.story.showcaseCta}</span>
                </span>
              </div>
            </button>

            <div className="pwh-couple-showcase-body">
              <span className="pwh-couple-showcase-badge">{t.story.showcaseBadge}</span>
              <h3 className="pwh-couple-showcase-names">{coupleDisplayTitle}</h3>
              <p className="pwh-couple-showcase-meta">
                {displayDateLabel} • {activeVenueLabel}
              </p>
              <blockquote className="pwh-couple-showcase-verse">
                {activeWedding?.description?.trim() || t.story.showcaseVerse}
              </blockquote>
            </div>
          </div>
        </Tilt3D>

        {(activeWedding?.bridePhoto ||
          activeWedding?.groomPhoto ||
          activeWedding?.brideFamily ||
          activeWedding?.groomFamily) && (
          <div className="pwh-story-grid" style={{ marginBottom: "2rem" }}>
            <Tilt3D maxTilt={4}>
              <article className="pwh-story-card pwh-reveal">
                {activeWedding?.bridePhoto && (
                  <img
                    src={activeWedding.bridePhoto}
                    alt={bride}
                    style={{
                      width: 84,
                      height: 84,
                      borderRadius: "50%",
                      objectFit: "cover",
                      marginBottom: "0.75rem",
                      border: "2px solid var(--gold-primary, #C59B27)",
                    }}
                  />
                )}
                <h3 className="pwh-story-heading">{bride}</h3>
                {activeWedding?.brideFamily && (
                  <p className="pwh-story-desc">{activeWedding.brideFamily}</p>
                )}
              </article>
            </Tilt3D>

            {groom && (
              <Tilt3D maxTilt={4}>
                <article className="pwh-story-card pwh-reveal">
                  {activeWedding?.groomPhoto && (
                    <img
                      src={activeWedding.groomPhoto}
                      alt={groom}
                      style={{
                        width: 84,
                        height: 84,
                        borderRadius: "50%",
                        objectFit: "cover",
                        marginBottom: "0.75rem",
                        border: "2px solid var(--gold-primary, #C59B27)",
                      }}
                    />
                  )}
                  <h3 className="pwh-story-heading">{groom}</h3>
                  {activeWedding?.groomFamily && (
                    <p className="pwh-story-desc">{activeWedding.groomFamily}</p>
                  )}
                </article>
              </Tilt3D>
            )}
          </div>
        )}

        <div className="pwh-story-grid">
          {t.story.items.map((item, idx) => (
            <Tilt3D key={idx} maxTilt={5}>
              <article
                className="pwh-story-card pwh-reveal"
                style={{ transitionDelay: `${idx * 90}ms` }}
              >
                <span className="pwh-story-date">{item.date}</span>
                <h3 className="pwh-story-heading">{item.heading}</h3>
                <p className="pwh-story-desc">{item.description}</p>
              </article>
            </Tilt3D>
          ))}
        </div>
      </section>

      {/* ==================== PRE-WEDDING GALLERY WITH LIGHTBOX ==================== */}
      <section id="gallery" className="pwh-gallery-wrapper">
        <div className="pwh-section">
          <div className="pwh-section-header pwh-reveal">
            <span className="pwh-section-tag">{t.gallery.tag}</span>
            <h2 className="pwh-section-title">{t.gallery.title}</h2>
            <p className="pwh-section-sub">{t.gallery.subtitle}</p>
            <div className="pwh-section-divider" />
          </div>

          <div className="pwh-gallery-grid">
            {resolvedPreWeddingGallery.map((photo, index) => {
              const isWideTile = index === 0 || index === 3;
              return (
                <Tilt3D
                  key={photo.id}
                  maxTilt={4.5}
                  className={isWideTile ? "pwh-gallery-wide" : "pwh-gallery-tall"}
                >
                  <button
                    type="button"
                    className="pwh-gallery-card pwh-reveal"
                    style={{ transitionDelay: `${index * 80}ms` }}
                    onClick={() => openPreWeddingLightbox(index)}
                    aria-label={`${photo.title} — ${t.gallery.viewPhoto}`}
                  >
                    <LuxuryPhoto
                      src={photo.src}
                      fallbackSrc={photo.fallbackSrc}
                      alt={photo.alt}
                      width={photo.width}
                      height={photo.height}
                      objectPosition={photo.objectPosition}
                      className="pwh-photo-cover"
                    />
                    <div className="pwh-photo-overlay">
                      <div className="pwh-photo-caption">
                        <span className="pwh-photo-sub">{photo.subtitle}</span>
                        <h3 className="pwh-photo-title">{photo.title}</h3>
                      </div>
                      <span className="pwh-zoom-chip">
                        <svg
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <polyline points="15 3 21 3 21 9" />
                          <polyline points="9 21 3 21 3 15" />
                          <line x1="21" y1="3" x2="14" y2="10" />
                          <line x1="3" y1="21" x2="10" y2="14" />
                        </svg>
                        <span>{t.gallery.viewPhoto}</span>
                      </span>
                    </div>
                  </button>
                </Tilt3D>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== SEPARATE CEREMONY PHOTO SECTIONS ==================== */}
      <section id="ceremonies" className="pwh-ceremonies-section">
        <div className="pwh-section">
          <div className="pwh-section-header pwh-reveal">
            <span className="pwh-section-tag">{t.ceremonies.tag}</span>
            <h2 className="pwh-section-title">{t.ceremonies.title}</h2>
            <p className="pwh-section-sub">{t.ceremonies.subtitle}</p>
            <div className="pwh-section-divider" />

            {/* Ceremony Quick-Jump Pills */}
            <div className="pwh-ceremony-nav" role="navigation" aria-label={t.ceremonies.title}>
              {CEREMONY_ORDER.map((cKey) => (
                <button
                  type="button"
                  key={cKey}
                  className="pwh-ceremony-pill-btn"
                  onClick={() => handleNavScroll(`ceremony-${cKey}`)}
                >
                  {t.ceremonies.sections[cKey].title.split("—")[0].trim()}
                </button>
              ))}
            </div>
          </div>

          <div className="pwh-ceremonies-stack">
            {CEREMONY_ORDER.map((ceremonyKey, cIdx) => {
              const section = t.ceremonies.sections[ceremonyKey];
              const photos = PUBLIC_WEDDING_MEDIA.ceremonies[ceremonyKey];
              const isDarkShowcase = ceremonyKey === "sangeet" || ceremonyKey === "wedding";

              return (
                <Reveal3D key={ceremonyKey} delay={cIdx * 0.06}>
                  <article
                    id={`ceremony-${ceremonyKey}`}
                    className={`pwh-ceremony-block ${
                      isDarkShowcase ? "is-plum" : "is-ivory"
                    } ${cIdx % 2 === 1 ? "is-reversed" : ""}`}
                  >
                  <div className="pwh-ceremony-info">
                    <span className="pwh-ceremony-badge">{section.badge}</span>
                    <h3 className="pwh-ceremony-title">{section.title}</h3>

                    <div className="pwh-ceremony-meta">
                      <span className="pwh-ceremony-meta-chip">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12 6 12 12 16 14" />
                        </svg>
                        <span>{section.dateTime}</span>
                      </span>
                      <span className="pwh-ceremony-meta-chip">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                        <span>{section.venue}</span>
                      </span>
                    </div>

                    <p className="pwh-ceremony-desc">{section.description}</p>

                    <div className="pwh-ceremony-attire">
                      <strong>{t.ceremonies.attireLabel}</strong> {section.attire}
                    </div>
                  </div>

                  <div className="pwh-ceremony-photos">
                    {photos.map((photo, pIdx) => {
                      const pCopy = section.photos[photo.id];
                      return (
                        <button
                          type="button"
                          key={photo.id}
                          className="pwh-ceremony-photo-card"
                          onClick={() => openCeremonyLightbox(ceremonyKey, pIdx)}
                          aria-label={`${pCopy?.title || section.title} — ${t.ceremonies.viewMoments}`}
                        >
                          <LuxuryPhoto
                            src={photo.src}
                            fallbackSrc={photo.fallbackSrc}
                            alt={pCopy?.alt || section.title}
                            width={photo.width}
                            height={photo.height}
                            objectPosition={photo.objectPosition}
                            className="pwh-photo-cover"
                          />
                          <div className="pwh-ceremony-photo-caption">
                            <span className="pwh-ceremony-photo-sub">{pCopy?.subtitle}</span>
                            <span className="pwh-ceremony-photo-title">{pCopy?.title}</span>
                          </div>
                          <span className="pwh-ceremony-zoom-icon" aria-hidden="true">
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <polyline points="15 3 21 3 21 9" />
                              <polyline points="9 21 3 21 3 15" />
                              <line x1="21" y1="3" x2="14" y2="10" />
                              <line x1="3" y1="21" x2="10" y2="14" />
                            </svg>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  </article>
                </Reveal3D>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== DEDICATED WEDDING CINEMATIC VIDEO SECTION ==================== */}
      <section id="film" className="pwh-film-wrapper">
        <div className="pwh-film-container">
          <div className="pwh-section-header pwh-reveal">
            <span className="pwh-section-tag pwh-tag-gold">{t.film.tag}</span>
            <h2 className="pwh-section-title pwh-title-ivory">{t.film.title}</h2>
            <p className="pwh-section-sub pwh-sub-ivory">{t.film.subtitle}</p>
            <div className="pwh-section-divider" />
          </div>

          <Reveal3D>
            <Tilt3D maxTilt={2.2}>
              <div ref={videoShellRef} className="pwh-cinema-frame pwh-cinema-ornate-frame">
                <span className="pwh-frame-corner pwh-corner-tl" aria-hidden="true" />
                <span className="pwh-frame-corner pwh-corner-tr" aria-hidden="true" />
                <span className="pwh-frame-corner pwh-corner-bl" aria-hidden="true" />
                <span className="pwh-frame-corner pwh-corner-br" aria-hidden="true" />
                <div className="pwh-cinema-topbar">
              <span className="pwh-cinema-badge">{t.film.badge}</span>
              <span className="pwh-cinema-duration">{t.film.durationLabel}</span>
            </div>

            <div className="pwh-video-stage">
              {hasPlayableVideo ? (
                <>
                  <video
                    ref={videoRef}
                    className="pwh-video-el"
                    poster={resolvedVideoPoster}
                    preload="metadata"
                    playsInline
                    muted={isMuted}
                    onClick={toggleVideoPlay}
                    onError={() => setHasVideoError(true)}
                    onPlay={() => {
                      setIsPlaying(true);
                      setHasStartedVideo(true);
                    }}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                    onTimeUpdate={(e) => {
                      const vid = e.currentTarget;
                      if (vid.duration) {
                        setVideoProgress((vid.currentTime / vid.duration) * 100);
                      }
                    }}
                  >
                    {resolvedVideoSources.map((srcObj) => (
                      <source
                        key={srcObj.src}
                        src={srcObj.src}
                        type={srcObj.type}
                        onError={() => {
                          if (resolvedVideoSources.length <= 1) {
                            setHasVideoError(true);
                          }
                        }}
                      />
                    ))}
                    {t.film.unsupportedText}
                  </video>

                  {/* Center Luxury Play Button Overlay (shown when paused/before playing) */}
                  {!isPlaying && (
                    <div
                      className={`pwh-video-overlay ${hasStartedVideo ? "is-paused" : ""}`}
                      onClick={toggleVideoPlay}
                    >
                      <button
                        type="button"
                        className="pwh-play-orb"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleVideoPlay();
                        }}
                        aria-label={t.film.playCta}
                      >
                        <span className="pwh-play-orb-ring" aria-hidden="true" />
                        <svg
                          width="28"
                          height="28"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          style={{ marginLeft: 3 }}
                        >
                          <polygon points="6 4 20 12 6 20 6 4" />
                        </svg>
                      </button>
                      <div className="pwh-video-overlay-meta">
                        <h3 className="pwh-video-overlay-title">{t.film.filmTitle}</h3>
                        <p className="pwh-video-overlay-caption">{t.film.filmCaption}</p>
                        <span className="pwh-video-play-pill">{t.film.playCta}</span>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="pwh-video-fallback">
                  <LuxuryPhoto
                    src={resolvedVideoPoster}
                    fallbackSrc={PUBLIC_WEDDING_MEDIA.film.fallbackPoster}
                    alt={t.film.filmTitle}
                    className="pwh-photo-cover"
                  />
                  <div className="pwh-video-overlay">
                    <div className="pwh-video-overlay-meta">
                      <span className="pwh-video-play-pill">{t.film.badge}</span>
                      <h3 className="pwh-video-overlay-title">{t.film.emptyTitle}</h3>
                      <p className="pwh-video-overlay-caption">{t.film.emptyDescription}</p>
                      <button
                        type="button"
                        className="pwh-vctrl-btn"
                        style={{ marginTop: 8 }}
                        onClick={() => handleNavScroll("gallery")}
                      >
                        {t.film.emptyCta}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Luxury Cinema Control Bar (shown when a playable video is present) */}
            {hasPlayableVideo && (
              <div className="pwh-video-controls">
                <button
                  type="button"
                  className="pwh-vctrl-btn"
                  onClick={toggleVideoPlay}
                  aria-label={isPlaying ? t.film.pauseCta : t.film.playCta}
                >
                  {isPlaying ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="6" y="4" width="4" height="16" />
                      <rect x="14" y="4" width="4" height="16" />
                    </svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="6 4 20 12 6 20 6 4" />
                    </svg>
                  )}
                  <span>{isPlaying ? t.film.pauseCta : t.film.playCta}</span>
                </button>

                <input
                  type="range"
                  min={0}
                  max={100}
                  step={0.5}
                  value={videoProgress}
                  onChange={handleVideoSeek}
                  className="pwh-video-scrubber"
                  aria-label="Video timeline"
                />

                <div className="pwh-vctrl-right">
                  <button
                    type="button"
                    className="pwh-vctrl-icon-btn"
                    onClick={replayVideo}
                    title={t.film.replayCta}
                    aria-label={t.film.replayCta}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <polyline points="1 4 1 10 7 10" />
                      <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="pwh-vctrl-icon-btn"
                    onClick={toggleVideoMute}
                    title={isMuted ? t.film.unmuteCta : t.film.muteCta}
                    aria-label={isMuted ? t.film.unmuteCta : t.film.muteCta}
                  >
                    {isMuted ? (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                        <line x1="23" y1="9" x2="17" y2="15" />
                        <line x1="17" y1="9" x2="23" y2="15" />
                      </svg>
                    ) : (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                      </svg>
                    )}
                  </button>
                  <button
                    type="button"
                    className="pwh-vctrl-icon-btn"
                    onClick={handleVideoFullscreen}
                    title={t.film.fullscreenCta}
                    aria-label={t.film.fullscreenCta}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <polyline points="15 3 21 3 21 9" />
                      <polyline points="9 21 3 21 3 15" />
                      <line x1="21" y1="3" x2="14" y2="10" />
                      <line x1="3" y1="21" x2="10" y2="14" />
                    </svg>
                  </button>
                </div>
              </div>
            )}
              </div>
            </Tilt3D>
          </Reveal3D>
        </div>
      </section>

      {/* ==================== CELEBRATION ITINERARY SECTION ==================== */}
      <section id="itinerary" className="pwh-events-wrapper">
        <div className="pwh-events-container">
          <div className="pwh-section-header pwh-reveal">
            <span className="pwh-section-tag">{t.itinerary.tag}</span>
            <h2 className="pwh-section-title">{t.itinerary.title}</h2>
            <div className="pwh-section-divider" />
          </div>

          <div className="pwh-timeline-grid">
            {activeEvents.length > 0
              ? activeEvents.map((ev, index) => {
                  const isHighlighted = ev.eventType === "WEDDING";
                  const dateLabel = new Date(ev.eventDate).toLocaleDateString(
                    language === "mr" ? "mr-IN" : "en-US",
                    { month: "short", day: "numeric" }
                  );
                  const timeLabel = ev.startTime
                    ? ev.endTime
                      ? `${ev.startTime} – ${ev.endTime}`
                      : ev.startTime
                    : dateLabel;
                  const ceremonyAnchor = (["HALDI", "MEHENDI", "SANGEET", "WEDDING"].includes(
                    ev.eventType
                  )
                    ? ev.eventType.toLowerCase()
                    : "wedding") as CeremonyKey;
                  return (
                    <Tilt3D key={ev.id} maxTilt={5}>
                      <div
                        className="pwh-event-box pwh-reveal"
                        style={{
                          transitionDelay: `${index * 80}ms`,
                          ...(isHighlighted ? { border: "1.5px solid var(--gold-light)" } : {}),
                        }}
                      >
                        <div className="pwh-event-header">
                          <span
                            className="pwh-event-pill"
                            style={
                              isHighlighted
                                ? { background: "var(--gold-gradient)", color: "#1A0618" }
                                : undefined
                            }
                          >
                            {t.itinerary.eventTypeLabels[ev.eventType] || ev.eventType}
                          </span>
                          <span
                            style={{
                              fontSize: 13,
                              fontWeight: 700,
                              color: isHighlighted ? "var(--gold-dark)" : "var(--plum-primary)",
                            }}
                          >
                            {dateLabel}
                          </span>
                        </div>
                        <h3 className="pwh-event-title">{ev.name}</h3>
                        <div className="pwh-event-meta-row">
                          <div className="pwh-event-meta-item">
                            <span className="pwh-event-icon">🕒</span>
                            <span>{timeLabel}</span>
                          </div>
                          {(ev.venue || ev.address) && (
                            <div className="pwh-event-meta-item">
                              <span className="pwh-event-icon">📍</span>
                              <span>{ev.venue || ev.address}</span>
                            </div>
                          )}
                        </div>
                        {ev.description && (
                          <div className="pwh-event-attire">{ev.description}</div>
                        )}
                        <button
                          type="button"
                          className="pwh-event-gallery-link"
                          onClick={() => openCeremonyLightbox(ceremonyAnchor, 0)}
                        >
                          {t.itinerary.viewGalleryCta}
                        </button>
                      </div>
                    </Tilt3D>
                  );
                })
              : t.itinerary.items.map((eventItem, index) => {
                  const isHighlighted = index === 3;
                  return (
                    <Tilt3D key={eventItem.ceremonyKey} maxTilt={5}>
                      <div
                        className="pwh-event-box pwh-reveal"
                        style={{
                          transitionDelay: `${index * 80}ms`,
                          ...(isHighlighted ? { border: "1.5px solid var(--gold-light)" } : {}),
                        }}
                      >
                        <div className="pwh-event-header">
                          <span
                            className="pwh-event-pill"
                            style={
                              isHighlighted
                                ? { background: "var(--gold-gradient)", color: "#1A0618" }
                                : undefined
                            }
                          >
                            {eventItem.pill}
                          </span>
                          <span
                            style={{
                              fontSize: 13,
                              fontWeight: 700,
                              color: isHighlighted ? "var(--gold-dark)" : "var(--plum-primary)",
                            }}
                          >
                            {eventItem.date}
                          </span>
                        </div>
                        <h3 className="pwh-event-title">{eventItem.title}</h3>
                        <div className="pwh-event-meta-row">
                          <div className="pwh-event-meta-item">
                            <span className="pwh-event-icon">🕒</span>
                            <span>{eventItem.time}</span>
                          </div>
                          <div className="pwh-event-meta-item">
                            <span className="pwh-event-icon">📍</span>
                            <span>{eventItem.location}</span>
                          </div>
                        </div>
                        <div className="pwh-event-attire">
                          <strong>{t.itinerary.attireLabel}</strong> {eventItem.attire}
                        </div>
                        <button
                          type="button"
                          className="pwh-event-gallery-link"
                          onClick={() => openCeremonyLightbox(eventItem.ceremonyKey, 0)}
                        >
                          {t.itinerary.viewGalleryCta}
                        </button>
                      </div>
                    </Tilt3D>
                  );
                })}
          </div>
        </div>
      </section>

      {/* ==================== THE VENUE SECTION ==================== */}
      <section id="venue" className="pwh-section">
        <div className="pwh-section-header pwh-reveal">
          <span className="pwh-section-tag">{t.venue.tag}</span>
          <h2 className="pwh-section-title">{t.venue.title}</h2>
          <div className="pwh-section-divider" />
        </div>

        <Tilt3D maxTilt={2.5}>
          <div className="pwh-venue-card pwh-reveal">
            <div className="pwh-venue-image-wrap">
              <LuxuryPhoto
                src={PUBLIC_WEDDING_MEDIA.venue.palaceImage}
                fallbackSrc={PUBLIC_WEDDING_MEDIA.venue.fallbackImage}
                alt={t.venue.imageAlt}
                width={PUBLIC_WEDDING_MEDIA.venue.width}
                height={PUBLIC_WEDDING_MEDIA.venue.height}
                className="pwh-photo-cover"
              />
              <div className="pwh-venue-image-scrim" aria-hidden="true" />
              <span className="pwh-venue-badge">{t.venue.badge}</span>
            </div>
            <div className="pwh-venue-content">
              <h3 className="pwh-venue-name">
                {venueProp?.trim() ||
                  activeWedding?.venueName?.trim() ||
                  activeWedding?.venue?.trim() ||
                  t.venue.name}
              </h3>
              <div className="pwh-venue-loc">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>
                  {activeWedding?.venueAddress?.trim() ||
                    activeWedding?.venueLocation?.trim() ||
                    t.venue.location}
                </span>
              </div>
              <p className="pwh-venue-desc">{t.venue.description}</p>
              <div className="pwh-venue-highlights">
                <div className="pwh-venue-highlight-item">
                  <span style={{ color: "var(--gold-dark)" }}>⛵</span>
                  <span>{t.venue.highlights[0]}</span>
                </div>
                <div className="pwh-venue-highlight-item">
                  <span style={{ color: "var(--gold-dark)" }}>🛬</span>
                  <span>{t.venue.highlights[1]}</span>
                </div>
                <div className="pwh-venue-highlight-item">
                  <span style={{ color: "var(--gold-dark)" }}>🏨</span>
                  <span>{t.venue.highlights[2]}</span>
                </div>
              </div>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(
                  venueProp?.trim() ||
                    activeWedding?.venueLocation?.trim() ||
                    activeWedding?.venue?.trim() ||
                    "Lake Palace Udaipur"
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="pwh-btn-secondary"
                style={{ alignSelf: "flex-start", color: "var(--plum-darkest)", borderColor: "var(--gold-primary)" }}
              >
                {t.venue.mapsCta}
              </a>
            </div>
          </div>
        </Tilt3D>
      </section>

      {/* ==================== INTERACTIVE RSVP SECTION ==================== */}
      <section id="rsvp" className="pwh-rsvp-wrapper">
        <div className="pwh-rsvp-card pwh-reveal">
          <div className="pwh-rsvp-header">
            <span className="pwh-section-tag">{t.rsvp.tag}</span>
            <h2 className="pwh-rsvp-title">{t.rsvp.title}</h2>
            <p className="pwh-rsvp-sub">{t.rsvp.subtitle}</p>
          </div>

          {rsvpSubmitted ? (
            <div
              className={`pwh-rsvp-success-banner ${
                rsvpSubmitMode === "fallback" ? "is-offline" : ""
              }`}
              role="status"
            >
              <div className="pwh-rsvp-success-title">
                {rsvpSubmitMode === "fallback"
                  ? t.rsvp.offlineSuccessTitle
                  : t.rsvp.successTitle}
              </div>
              <p className="pwh-rsvp-success-desc">
                {rsvpSubmitMode === "fallback"
                  ? t.rsvp.offlineSuccessDesc
                  : t.rsvp.successDesc}
              </p>
              <button
                type="button"
                className="pwh-btn-portal-nav"
                style={{ marginTop: 18 }}
                onClick={() => {
                  setRsvpSubmitted(false);
                  setRsvpError("");
                }}
              >
                {t.rsvp.submitAnother}
              </button>
            </div>
          ) : (
            <form onSubmit={handleRsvpSubmit}>
              {rsvpError && (
                <div className="pwh-rsvp-error-banner" role="alert">
                  {rsvpError}
                </div>
              )}
              <div className="pwh-form-grid">
                <div className="pwh-form-col-full">
                  <div className="pwh-form-group">
                    <label className="pwh-form-label">{t.rsvp.attendingQuestion}</label>
                    <div className="pwh-radio-group">
                      <div
                        className={`pwh-radio-label ${rsvpAttending === "YES" ? "active" : ""}`}
                        onClick={() => setRsvpAttending("YES")}
                      >
                        <input
                          type="radio"
                          name="attending"
                          checked={rsvpAttending === "YES"}
                          onChange={() => setRsvpAttending("YES")}
                        />
                        <span>{t.rsvp.acceptOption}</span>
                      </div>
                      <div
                        className={`pwh-radio-label ${rsvpAttending === "NO" ? "active" : ""}`}
                        onClick={() => setRsvpAttending("NO")}
                      >
                        <input
                          type="radio"
                          name="attending"
                          checked={rsvpAttending === "NO"}
                          onChange={() => setRsvpAttending("NO")}
                        />
                        <span>{t.rsvp.declineOption}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pwh-form-group">
                  <label className="pwh-form-label">{t.rsvp.fullNameLabel}</label>
                  <input
                    type="text"
                    required
                    placeholder={t.rsvp.fullNamePlaceholder}
                    className="pwh-form-input"
                    value={rsvpFullName}
                    onChange={(e) => setRsvpFullName(e.target.value)}
                  />
                </div>

                <div className="pwh-form-group">
                  <label className="pwh-form-label">{t.rsvp.emailLabel}</label>
                  <input
                    type="email"
                    required
                    placeholder={t.rsvp.emailPlaceholder}
                    className="pwh-form-input"
                    value={rsvpEmail}
                    onChange={(e) => setRsvpEmail(e.target.value)}
                  />
                </div>

                <div className="pwh-form-group">
                  <label className="pwh-form-label">{t.rsvp.phoneLabel}</label>
                  <input
                    type="tel"
                    placeholder={t.rsvp.phonePlaceholder}
                    className="pwh-form-input"
                    value={rsvpPhone}
                    onChange={(e) => setRsvpPhone(e.target.value)}
                  />
                </div>

                <div className="pwh-form-group">
                  <label className="pwh-form-label">{t.rsvp.guestCountLabel}</label>
                  <select
                    className="pwh-form-select"
                    value={rsvpGuestsCount}
                    onChange={(e) => setRsvpGuestsCount(e.target.value)}
                  >
                    <option value="1">{t.rsvp.guestCountOptions.one}</option>
                    <option value="2">{t.rsvp.guestCountOptions.two}</option>
                    <option value="3">{t.rsvp.guestCountOptions.three}</option>
                    <option value="4">{t.rsvp.guestCountOptions.fourPlus}</option>
                  </select>
                </div>

                <div className="pwh-form-col-full">
                  <div className="pwh-form-group">
                    <label className="pwh-form-label">{t.rsvp.dietaryLabel}</label>
                    <select
                      className="pwh-form-select"
                      value={rsvpDietary}
                      onChange={(e) => setRsvpDietary(e.target.value)}
                    >
                      <option value="Vegetarian">{t.rsvp.dietaryOptions.vegetarian}</option>
                      <option value="Jain">{t.rsvp.dietaryOptions.jain}</option>
                      <option value="Non-Vegetarian">{t.rsvp.dietaryOptions.nonVegetarian}</option>
                      <option value="Vegan">{t.rsvp.dietaryOptions.vegan}</option>
                    </select>
                  </div>
                </div>

                <div className="pwh-form-col-full">
                  <div className="pwh-form-group">
                    <label className="pwh-form-label">{t.rsvp.wishesLabel}</label>
                    <textarea
                      rows={3}
                      placeholder={t.rsvp.wishesPlaceholder}
                      className="pwh-form-textarea"
                      value={rsvpMessage}
                      onChange={(e) => setRsvpMessage(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="pwh-btn-submit-rsvp"
                disabled={rsvpSubmitting}
              >
                {rsvpSubmitting ? t.rsvp.submittingButton : t.rsvp.submitButton}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer className="pwh-footer">
        <div className="pwh-footer-crest" aria-hidden="true">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="9" cy="12" r="5" />
            <circle cx="15" cy="12" r="5" />
            <path
              d="M12 4.5 L12.8 6.5 L15 7.2 L13.2 8.8 L13.8 11 L12 9.8 L10.2 11 L10.8 8.8 L9 7.2 L11.2 6.5 Z"
              fill="#DFC27E"
              stroke="none"
            />
          </svg>
        </div>

        <div className="pwh-footer-names">{coupleDisplayTitle}</div>
        <div className="pwh-footer-meta">
          {displayDateLabel} • {activeVenueLabel}
        </div>
        {(activeWedding?.primaryContactName ||
          activeWedding?.primaryContactPhone ||
          activeWedding?.primaryContactEmail) && (
          <div className="pwh-footer-meta" style={{ opacity: 0.9, marginTop: "-0.5rem" }}>
            {[
              activeWedding.primaryContactName,
              activeWedding.primaryContactPhone,
              activeWedding.primaryContactEmail,
            ]
              .filter(Boolean)
              .join(" • ")}
          </div>
        )}

        <div className="pwh-footer-links">
          <button
            type="button"
            className="pwh-footer-link"
            onClick={() => handleNavScroll("story")}
          >
            {t.footer.ourStory}
          </button>
          <button
            type="button"
            className="pwh-footer-link"
            onClick={() => handleNavScroll("gallery")}
          >
            {t.footer.gallery}
          </button>
          <button
            type="button"
            className="pwh-footer-link"
            onClick={() => handleNavScroll("ceremonies")}
          >
            {t.footer.ceremonies}
          </button>
          <button
            type="button"
            className="pwh-footer-link"
            onClick={() => handleNavScroll("film")}
          >
            {t.footer.film}
          </button>
          <button
            type="button"
            className="pwh-footer-link"
            onClick={() => handleNavScroll("itinerary")}
          >
            {t.footer.events}
          </button>
          <button
            type="button"
            className="pwh-footer-link"
            onClick={() => handleNavScroll("venue")}
          >
            {t.footer.palace}
          </button>
          <button
            type="button"
            className="pwh-footer-link"
            onClick={() => handleNavScroll("rsvp")}
          >
            {t.footer.rsvp}
          </button>
          {token ? (
            <button
              type="button"
              className="pwh-footer-link"
              style={{ color: "var(--gold-light)" }}
              onClick={() => navigate("/dashboard")}
            >
              {t.footer.coordinatorDashboard}
            </button>
          ) : (
            <button
              type="button"
              className="pwh-footer-link"
              style={{ color: "var(--gold-light)" }}
              onClick={() => navigate("/login")}
            >
              {t.footer.agencySignIn}
            </button>
          )}
        </div>

        <div className="pwh-footer-copy">{t.footer.copyright}</div>
      </footer>

      {/* ==================== PHOTO LIGHTBOX MODAL ==================== */}
      {activeLightboxItem && lightboxIndex !== null && (
        <div
          className="pwh-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t.lightbox.dialogLabel}
          onClick={closeLightbox}
        >
          <div
            className="pwh-lightbox-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pwh-lightbox-header">
              <div className="pwh-lightbox-meta">
                <span className="pwh-lightbox-tag">
                  {activeLightboxItem.collectionLabel}
                </span>
                <span className="pwh-lightbox-counter">
                  {lightboxIndex + 1} / {lightboxItems.length}
                </span>
              </div>
              <button
                type="button"
                className="pwh-lightbox-close"
                onClick={closeLightbox}
                aria-label={t.lightbox.closeLabel}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="pwh-lightbox-stage">
              {lightboxItems.length > 1 && (
                <button
                  type="button"
                  className="pwh-lightbox-nav pwh-lightbox-prev"
                  onClick={() =>
                    setLightboxIndex(
                      (lightboxIndex - 1 + lightboxItems.length) % lightboxItems.length
                    )
                  }
                  aria-label={t.lightbox.prevLabel}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                </button>
              )}

              <LuxuryPhoto
                src={activeLightboxItem.src}
                fallbackSrc={activeLightboxItem.fallbackSrc}
                alt={activeLightboxItem.alt}
                className="pwh-lightbox-img"
                priority
              />

              {lightboxItems.length > 1 && (
                <button
                  type="button"
                  className="pwh-lightbox-nav pwh-lightbox-next"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex + 1) % lightboxItems.length)
                  }
                  aria-label={t.lightbox.nextLabel}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              )}
            </div>

            <div className="pwh-lightbox-footer">
              <h3 className="pwh-lightbox-title">{activeLightboxItem.title}</h3>
              <p className="pwh-lightbox-subtitle">{activeLightboxItem.subtitle}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
