import React from "react";

interface PetalConfig {
  id: number;
  kind: "marigold" | "rose";
  left: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  spinX: string;
  spinY: string;
  mobileHide?: boolean;
}

const PETALS: PetalConfig[] = [
  { id: 1, kind: "marigold", left: "5%", size: 15, duration: "13s", delay: "-2s", drift: "42px", spinX: "320deg", spinY: "210deg" },
  { id: 2, kind: "rose", left: "13%", size: 13, duration: "15s", delay: "-7s", drift: "-36px", spinX: "280deg", spinY: "340deg" },
  { id: 3, kind: "marigold", left: "22%", size: 16, duration: "12s", delay: "-4s", drift: "50px", spinX: "400deg", spinY: "180deg", mobileHide: true },
  { id: 4, kind: "rose", left: "31%", size: 14, duration: "16s", delay: "-10s", drift: "-44px", spinX: "260deg", spinY: "300deg" },
  { id: 5, kind: "marigold", left: "40%", size: 12, duration: "14s", delay: "-1s", drift: "30px", spinX: "350deg", spinY: "240deg", mobileHide: true },
  { id: 6, kind: "rose", left: "49%", size: 15, duration: "17s", delay: "-8s", drift: "-32px", spinX: "300deg", spinY: "260deg" },
  { id: 7, kind: "marigold", left: "58%", size: 14, duration: "13.5s", delay: "-5s", drift: "46px", spinX: "360deg", spinY: "200deg" },
  { id: 8, kind: "rose", left: "67%", size: 16, duration: "15.5s", delay: "-11s", drift: "-40px", spinX: "290deg", spinY: "310deg", mobileHide: true },
  { id: 9, kind: "marigold", left: "75%", size: 13, duration: "12.5s", delay: "-3s", drift: "35px", spinX: "340deg", spinY: "220deg" },
  { id: 10, kind: "rose", left: "83%", size: 15, duration: "16.5s", delay: "-9s", drift: "-48px", spinX: "310deg", spinY: "290deg", mobileHide: true },
  { id: 11, kind: "marigold", left: "90%", size: 14, duration: "14.5s", delay: "-6s", drift: "28px", spinX: "380deg", spinY: "250deg" },
  { id: 12, kind: "rose", left: "96%", size: 12, duration: "13.8s", delay: "-12s", drift: "-30px", spinX: "270deg", spinY: "330deg", mobileHide: true },
];

/**
 * Lightweight GPU-accelerated 3D falling marigold & rose petals layer.
 * Pure CSS transforms + pointer-events: none for zero impact on interactivity or 60fps scrolling.
 */
export const Floating3DPetals: React.FC = () => {
  return (
    <div className="pwh-3d-petals-layer" aria-hidden="true">
      {PETALS.map((petal) => (
        <span
          key={petal.id}
          className={`pwh-3d-petal pwh-3d-petal-${petal.kind} ${
            petal.mobileHide ? "pwh-petal-desktop-only" : ""
          }`}
          style={
            {
              left: petal.left,
              width: petal.size,
              height: petal.size,
              "--p-dur": petal.duration,
              "--p-delay": petal.delay,
              "--p-drift": petal.drift,
              "--p-rx": petal.spinX,
              "--p-ry": petal.spinY,
            } as React.CSSProperties
          }
        >
          <svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor">
            {petal.kind === "marigold" ? (
              <path d="M12 2C15.5 4.2 18 8.3 17.5 13C17.1 16.9 14.5 20.5 12 22C9.5 20.5 6.9 16.9 6.5 13C6 8.3 8.5 4.2 12 2Z" />
            ) : (
              <path d="M12 3C16.8 3.6 20 7.6 19.2 12.6C18.5 17 15 20.8 12 21.5C8.5 20.4 4.8 16.5 4.8 11.8C4.8 7 8 3.5 12 3Z" />
            )}
          </svg>
        </span>
      ))}
    </div>
  );
};
