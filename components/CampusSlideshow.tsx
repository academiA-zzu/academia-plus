"use client";

import { useEffect, useState } from "react";

/**
 * Slow background for the sign-in panel.
 *
 * With no pictures it drifts a gradient — still movement, no asset, nothing to
 * download. With pictures it cross-fades them every seven seconds and adds a
 * very slow zoom, which reads as calm rather than busy.
 *
 * Both are switched off when the visitor asks for reduced motion, and the
 * overlay keeps text contrast at the level the rest of the page assumes.
 */
export function CampusSlideshow({ images }: { images: string[] }) {
  const [index, setIndex] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setStill(query.matches);

    if (query.matches || images.length < 2) return;

    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % images.length),
      7000,
    );

    return () => window.clearInterval(timer);
  }, [images.length]);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {images.length === 0 ? (
        <div className={`absolute -inset-10 ${still ? "" : "campus-drift"}`}>
          <div
            className="h-full w-full"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.26), transparent 45%), radial-gradient(circle at 78% 72%, rgba(120,180,255,0.32), transparent 48%), radial-gradient(circle at 55% 30%, rgba(255,255,255,0.12), transparent 40%)",
            }}
          />
        </div>
      ) : (
        images.map((src, i) => (
          <div
            key={src}
            className="absolute inset-0 transition-opacity duration-[1600ms] ease-in-out"
            style={{ opacity: i === index ? 1 : 0 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              className={`h-full w-full object-cover ${still ? "" : "campus-kenburns"}`}
            />
          </div>
        ))
      )}

      {/* Contrast layer: without it, white text on a bright photograph fails. */}
      <div className="absolute inset-0 bg-[#062d59]/70" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#04203f] via-transparent to-[#04203f]/60" />
    </div>
  );
}
