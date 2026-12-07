"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { CINEMATIC_BLUR_DATA_URL } from "@/lib/images/blur-placeholder";
import { VARIANTS, VIEWPORT_ONCE } from "@/lib/motion/tokens";

interface GalleryShot {
  id: string;
  category: string;
  title: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  tip: string;
  aspectClass: string;
}

const GALLERY_SHOTS: GalleryShot[] = [
  {
    id: "portrait",
    category: "Portrait",
    title: "Golden-Hour Rim Light",
    src: "/images/hero-rooftop.jpg",
    alt: "Young woman laughing on a rooftop at golden hour with warm coral rim light",
    width: 1200,
    height: 900,
    tip: "Low angle + 45° rim light separates hair from skyline",
    aspectClass: "aspect-[4/3]",
  },
  {
    id: "street",
    category: "Street",
    title: "Neon Rain Reflections",
    src: "/images/street-rain.jpg",
    alt: "Rainy city street at night with neon reflections and lone person with umbrella",
    width: 900,
    height: 1200,
    tip: "Drop lens lower to double neon puddles on wet asphalt",
    aspectClass: "aspect-[3/4]",
  },
  {
    id: "couple",
    category: "Couple",
    title: "Sunset Shoreline Walk",
    src: "/images/couple-beach.jpg",
    alt: "Couple walking on a beach at sunset in warm backlit silhouettes",
    width: 1200,
    height: 900,
    tip: "Leave lead room ahead of their stride along the shoreline",
    aspectClass: "aspect-[4/3]",
  },
  {
    id: "product",
    category: "Product",
    title: "Minimal Rangefinder Studio",
    src: "/images/product-studio.jpg",
    alt: "Minimalist matte black retro camera lens on coral and violet gradient backdrop",
    width: 900,
    height: 1200,
    tip: "Soft top-left rim highlight carves matte metal edges",
    aspectClass: "aspect-[3/4]",
  },
  {
    id: "food",
    category: "Food",
    title: "Window-Lit Brunch Spread",
    src: "/images/food-brunch.jpg",
    alt: "Overhead shot of colorful brunch table lit by soft window light",
    width: 1200,
    height: 900,
    tip: "90° flatlay + diagonal cutlery creates instant depth",
    aspectClass: "aspect-[4/3]",
  },
  {
    id: "travel",
    category: "Travel",
    title: "Sunrise Ridge Vista",
    src: "/images/travel-mountain.jpg",
    alt: "Traveler on a mountain viewpoint at sunrise with wide leading lines",
    width: 1200,
    height: 900,
    tip: "Place traveler on lower-right third to anchor trail scale",
    aspectClass: "aspect-[4/3]",
  },
];

export function MasonryGallery() {
  return (
    <section id="gallery" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold tracking-widest text-[var(--accent-coral)] uppercase">
            Situation-Aware Gallery
          </span>
          <h2 className="text-section mt-2 font-bold">
            Coached across every scene you shoot
          </h2>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          Hover or focus any shot to preview its live coaching rule
        </p>
      </div>

      <div className="columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
        {GALLERY_SHOTS.map((shot) => (
          <motion.figure
            key={shot.id}
            tabIndex={0}
            variants={VARIANTS.slideUp}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
            className="gallery-ken-burns group glass-card relative break-inside-avoid overflow-hidden rounded-2xl p-2 transition focus-visible:ring-2 focus-visible:ring-[var(--accent-violet)]"
          >
            <div className={`relative w-full overflow-hidden rounded-xl bg-slate-950 ${shot.aspectClass}`}>
              <Image
                src={shot.src}
                alt={shot.alt}
                width={shot.width}
                height={shot.height}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                placeholder="blur"
                blurDataURL={CINEMATIC_BLUR_DATA_URL}
                className="h-full w-full object-cover transition-transform duration-500"
              />
              {/* Consistent warm cinematic grade & legibility scrim */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent"
              />
              <span className="absolute top-3 left-3 rounded-full border border-white/15 bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                {shot.category}
              </span>

              <figcaption className="absolute inset-x-3 bottom-3 space-y-1.5">
                <div className="font-display text-sm font-bold text-white">{shot.title}</div>
                <div className="flex items-start gap-1.5 rounded-xl border border-white/15 bg-black/75 px-3 py-2 text-xs text-emerald-300 opacity-95 backdrop-blur-md transition-transform duration-300 group-hover:translate-y-0 sm:translate-y-1 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:translate-y-0 sm:group-focus-visible:opacity-100">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-coral)]" aria-hidden="true" />
                  <span>{shot.tip}</span>
                </div>
              </figcaption>
            </div>
          </motion.figure>
        ))}
      </div>
    </section>
  );
}
