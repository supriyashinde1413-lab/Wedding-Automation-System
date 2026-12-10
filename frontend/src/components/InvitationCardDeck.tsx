import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import type { PublicLanguage, PublicWeddingTranslations } from "./publicWeddingTranslations";

export interface DeckCardImage {
  src: string;
  fallbackSrc?: string;
  alt: string;
}

interface InvitationCardDeckProps {
  language: PublicLanguage;
  copy: PublicWeddingTranslations["cardDeck"];
  coupleTitle: string;
  weddingDateLabel: string;
  venueLabel: string;
  images: [DeckCardImage, DeckCardImage, DeckCardImage, DeckCardImage];
  dynamicCeremonyLabels?: string[];
  onPreviewPhoto?: (index: number) => void;
}

const AUTO_ADVANCE_MS = 6000;
const DEVANAGARI_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

function formatCount(n: number, lang: PublicLanguage): string {
  const s = String(n);
  if (lang !== "mr") return s;
  return s
    .split("")
    .map((ch) => DEVANAGARI_DIGITS[Number(ch)] ?? ch)
    .join("");
}

/** Safe image frame with automatic fallback if a dynamic URL fails to load. */
const DeckCardPhoto: React.FC<{ image: DeckCardImage }> = ({ image }) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const activeSrc = failedSrc === image.src && image.fallbackSrc ? image.fallbackSrc : image.src;

  return (
    <img
      src={activeSrc}
      alt={image.alt}
      loading="lazy"
      decoding="async"
      className="pwh-deck-photo"
      onError={() => {
        if (image.fallbackSrc && activeSrc !== image.fallbackSrc) {
          setFailedSrc(image.src);
        }
      }}
    />
  );
};

/**
 * Interactive in-page one-by-one Marathi Invitation & Photo Card Deck.
 * Displays one 3D card at a time with Previous/Next controls, counter/dots, and optional auto-advance.
 */
export const InvitationCardDeck: React.FC<InvitationCardDeckProps> = ({
  language,
  copy,
  coupleTitle,
  weddingDateLabel,
  venueLabel,
  images,
  dynamicCeremonyLabels,
  onPreviewPhoto,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [isHoverPaused, setIsHoverPaused] = useState(false);

  const [prefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  });

  // Subtle 3D mouse tilt on active deck card
  const stageRef = useRef<HTMLDivElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(rawX, { stiffness: 200, damping: 24, mass: 0.55 });
  const rotateY = useSpring(rawY, { stiffness: 200, damping: 24, mass: 0.55 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el || prefersReducedMotion) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(hover: none)").matches) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawY.set((px - 0.5) * 6.5);
    rawX.set((0.5 - py) * 5);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
    setIsHoverPaused(false);
  };

  // Optional auto-advance timer
  useEffect(() => {
    if (!autoAdvance || isHoverPaused || prefersReducedMotion) return;
    const timer = window.setTimeout(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % 4);
    }, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, autoAdvance, isHoverPaused, prefersReducedMotion]);

  const goPrev = () => {
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + 4) % 4);
  };

  const goNext = () => {
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % 4);
  };

  const goTo = (idx: number) => {
    setDirection(idx >= activeIndex ? 1 : -1);
    setActiveIndex(idx);
  };

  const ceremonyPills =
    dynamicCeremonyLabels && dynamicCeremonyLabels.length > 0
      ? dynamicCeremonyLabels.slice(0, 3)
      : copy.cards.fourCeremonies;

  const activePhoto = images[activeIndex] || images[0];

  const cardTag =
    activeIndex === 0
      ? copy.cards.oneTag
      : activeIndex === 1
        ? copy.cards.twoTag
        : activeIndex === 2
          ? copy.cards.threeTag
          : copy.cards.fourTag;

  return (
    <section id="invitation-deck" className="pwh-deck-section">
      <div className="pwh-section-header pwh-reveal">
        <span className="pwh-section-tag">{copy.tag}</span>
        <h2 className="pwh-section-title">{copy.title}</h2>
        <p className="pwh-section-sub">{copy.subtitle}</p>
        <div className="pwh-section-divider" />
      </div>

      <div
        ref={stageRef}
        className="pwh-deck-stage"
        onMouseEnter={() => setIsHoverPaused(true)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <motion.div
          className="pwh-deck-tilt-wrap"
          style={
            prefersReducedMotion
              ? undefined
              : {
                  rotateX,
                  rotateY,
                  transformPerspective: 1200,
                  transformStyle: "preserve-3d",
                }
          }
        >
          <AnimatePresence mode="wait" custom={direction}>
            <motion.article
              key={activeIndex}
              custom={direction}
              className="pwh-deck-card"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      x: direction * 44,
                      rotateY: direction * 10,
                      scale: 0.96,
                    }
              }
              animate={{
                opacity: 1,
                x: 0,
                rotateY: 0,
                scale: 1,
                transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
              }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      x: direction * -40,
                      rotateY: direction * -8,
                      scale: 0.96,
                      transition: { duration: 0.32, ease: "easeIn" },
                    }
              }
            >
              {/* Photo Column */}
              <div
                className="pwh-deck-photo-col"
                onClick={() => onPreviewPhoto?.(activeIndex)}
                role={onPreviewPhoto ? "button" : undefined}
                tabIndex={onPreviewPhoto ? 0 : undefined}
                onKeyDown={(e) => {
                  if (onPreviewPhoto && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    onPreviewPhoto(activeIndex);
                  }
                }}
              >
                <DeckCardPhoto image={activePhoto} />
                <div className="pwh-deck-photo-scrim" aria-hidden="true" />
                <span className="pwh-deck-photo-pill">{cardTag}</span>
                <span className="pwh-deck-counter-badge">
                  {copy.cardLabel} {formatCount(activeIndex + 1, language)} / {formatCount(4, language)}
                </span>
              </div>

              {/* Poetic Marathi Invitation Column */}
              <div className="pwh-deck-body">
                {activeIndex === 0 && (
                  <>
                    <div className="pwh-deck-ganesh-row" aria-hidden="true">
                      <svg width="38" height="38" viewBox="0 0 64 64" fill="none">
                        <circle cx="32" cy="32" r="28" stroke="#C59B27" strokeWidth="1.4" strokeDasharray="3 3" />
                        <path d="M24 18 L32 9 L40 18 Z" fill="#C59B27" />
                        <path
                          d="M21 25 C21 19.5 26 16.5 32 16.5 C38 16.5 43 19.5 43 25 C43 29.5 40 33 36.5 34.5 C35 35.2 34 36.5 34 38.5 C34 42.5 37.2 44.5 40 43.2 C41.6 42.4 42.2 40.5 41.2 39.2"
                          stroke="#E5C158"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          fill="none"
                        />
                        <circle cx="32" cy="27.5" r="1.6" fill="#D9383A" />
                      </svg>
                    </div>
                    <h3 className="pwh-deck-heading">{copy.cards.oneHeading}</h3>
                    <p className="pwh-deck-subheading">{copy.cards.oneSubheading}</p>
                    <p className="pwh-deck-couple">{coupleTitle}</p>
                    <blockquote className="pwh-deck-verse">{copy.cards.oneVerse}</blockquote>
                  </>
                )}

                {activeIndex === 1 && (
                  <>
                    <span className="pwh-deck-kicker">{copy.cards.twoSubheading}</span>
                    <h3 className="pwh-deck-heading">{copy.cards.twoHeading}</h3>
                    <blockquote className="pwh-deck-verse">{copy.cards.twoVerse}</blockquote>
                    <div className="pwh-deck-meta-card">
                      <div className="pwh-deck-meta-row">
                        <span className="pwh-deck-meta-icon">✦</span>
                        <strong>{coupleTitle}</strong>
                      </div>
                      <div className="pwh-deck-meta-row">
                        <span className="pwh-deck-meta-icon">🗓️</span>
                        <span>{weddingDateLabel}</span>
                      </div>
                      <div className="pwh-deck-meta-row">
                        <span className="pwh-deck-meta-icon">📍</span>
                        <span>{venueLabel}</span>
                      </div>
                    </div>
                  </>
                )}

                {activeIndex === 2 && (
                  <>
                    <span className="pwh-deck-kicker">{copy.cards.threeSubheading}</span>
                    <h3 className="pwh-deck-heading">{copy.cards.threeHeading}</h3>
                    <blockquote className="pwh-deck-verse pwh-deck-verse-poetry">
                      {copy.cards.threeVerse}
                    </blockquote>
                    <p className="pwh-deck-couple-sign">— {coupleTitle}</p>
                  </>
                )}

                {activeIndex === 3 && (
                  <>
                    <span className="pwh-deck-kicker">{copy.cards.fourSubheading}</span>
                    <h3 className="pwh-deck-heading">{copy.cards.fourHeading}</h3>
                    <blockquote className="pwh-deck-verse">{copy.cards.fourVerse}</blockquote>
                    <div className="pwh-deck-chips">
                      {ceremonyPills.map((label) => (
                        <span key={label} className="pwh-deck-chip">
                          {label}
                        </span>
                      ))}
                    </div>
                  </>
                )}

                {/* Progress Strip when auto-advance is active */}
                {autoAdvance && !isHoverPaused && !prefersReducedMotion && (
                  <div className="pwh-deck-progress-track" aria-hidden="true">
                    <motion.div
                      key={`deck-prog-${activeIndex}`}
                      className="pwh-deck-progress-fill"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: AUTO_ADVANCE_MS / 1000, ease: "linear" }}
                    />
                  </div>
                )}

                {/* Card Controls: Previous, Dots, Auto-Advance Toggle, Next */}
                <div className="pwh-deck-controls">
                  <button
                    type="button"
                    className="pwh-deck-nav-btn"
                    onClick={goPrev}
                    aria-label={copy.prevCta}
                  >
                    <span>← {copy.prevCta}</span>
                  </button>

                  <div className="pwh-deck-center-controls">
                    <div className="pwh-deck-dots" role="tablist" aria-label={copy.title}>
                      {[0, 1, 2, 3].map((idx) => (
                        <button
                          key={idx}
                          type="button"
                          role="tab"
                          aria-selected={activeIndex === idx}
                          aria-label={`${copy.cardLabel} ${idx + 1}`}
                          className={`pwh-deck-dot ${activeIndex === idx ? "active" : ""}`}
                          onClick={() => goTo(idx)}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      className="pwh-deck-auto-btn"
                      onClick={() => setAutoAdvance((prev) => !prev)}
                    >
                      {autoAdvance ? `⏸ ${copy.pauseAutoCta}` : `▶ ${copy.playAutoCta}`}
                    </button>
                  </div>

                  <button
                    type="button"
                    className="pwh-deck-nav-btn pwh-deck-nav-next"
                    onClick={goNext}
                    aria-label={copy.nextCta}
                  >
                    <span>{copy.nextCta} →</span>
                  </button>
                </div>
              </div>
            </motion.article>
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
};
