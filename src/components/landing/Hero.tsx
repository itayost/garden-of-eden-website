"use client";

import { m } from "framer-motion";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { preferredScrollBehavior } from "@/lib/utils/scroll-behavior";
import { SITE_WHATSAPP } from "@/lib/whatsapp/site-numbers";

export interface HeroProps {
  eyebrow?: string;
  titleStart?: string;
  titleAccent?: string;
  titleEnd?: string;
  subtitle?: string;
  ctaLabel?: string;
  /** External (WhatsApp) by default; an internal path renders a Link. */
  ctaHref?: string;
  /** Background photo; the Haifa page keeps the default. */
  imageSrc?: string;
}

export function Hero({
  eyebrow,
  titleStart = "גלה את הפוטנציאל שלך",
  titleAccent = "מרכז האימונים",
  titleEnd = "שלנו",
  subtitle = "הצטרפו לקהילה שלנו היום וגלו את הפוטנציאל המלא שלכם עם מאמנים מומחים, ציוד מתקדם ותוכניות מנוי גמישות",
  ctaLabel = "הצטרפו עכשיו",
  ctaHref = `https://wa.me/${SITE_WHATSAPP}`,
  imageSrc = "/landing/hero-balance.webp",
}: HeroProps = {}) {
  const internalCta = ctaHref.startsWith("/");
  const anchorCta = ctaHref.startsWith("#");
  const scrollToId = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const offset = 80;
      const top = element.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: preferredScrollBehavior() });
    }
  };
  const scrollToAbout = () => scrollToId("about");

  return (
    <section className="relative">
      {/* Hero content */}
      <div className="relative h-screen min-h-[600px] max-h-[900px]">
        {/* Background Image */}
        <div className="absolute inset-0 bg-ink">
          <Image
            src={imageSrc}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          {/* Overlay for text readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/50" />
        </div>

        {/* Content */}
        <div className="relative z-10 container mx-auto px-6 h-full flex flex-col justify-end pb-20">
          {/* CSS entrance (transform only) so the headline paints before hydration */}
          <div className="max-w-2xl motion-safe:animate-in motion-safe:slide-in-from-bottom-8 motion-safe:duration-700">
            {eyebrow && (
              <span className="mb-4 inline-block rounded-full bg-brand-lime px-3 py-1 text-xs font-medium text-black">
                {eyebrow}
              </span>
            )}
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-[1.1] mb-6">
              {titleStart}
              <br />
              {eyebrow ? null : <span className="text-white">ב</span>}
              <span className="text-brand-lime">{titleAccent}</span> {titleEnd}
            </h1>

            <p className="text-white/70 text-lg mb-8 max-w-md">{subtitle}</p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap gap-4">
              <Button
                className="bg-brand-lime hover:bg-brand-lime-hover text-black font-medium rounded-full px-6 py-5"
                asChild
              >
                {anchorCta ? (
                  <a
                    href={ctaHref}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToId(ctaHref.slice(1));
                    }}
                  >
                    {ctaLabel}
                    <ArrowLeft className="w-4 h-4" />
                  </a>
                ) : internalCta ? (
                  <Link href={ctaHref}>
                    {ctaLabel}
                    <ArrowLeft className="w-4 h-4" />
                  </Link>
                ) : (
                  <a href={ctaHref} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="w-4 h-4" />
                    {ctaLabel}
                  </a>
                )}
              </Button>

              <Button
                variant="outline"
                className="bg-transparent border-white/30 text-white hover:bg-white/10 rounded-full px-6 py-5"
                onClick={scrollToAbout}
              >
                למידע נוסף
              </Button>
            </div>
          </div>

          {/* Scroll indicator - clickable */}
          <m.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            onClick={scrollToAbout}
            className="absolute bottom-8 left-6 cursor-pointer group"
            aria-label="גלול למטה"
          >
            <div className="w-8 h-14 border-2 border-white/30 group-hover:border-brand-lime/50 rounded-full flex justify-center pt-2 transition-colors">
              <m.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="w-1.5 h-3 bg-brand-lime rounded-full"
              />
            </div>
          </m.button>
        </div>
      </div>
    </section>
  );
}
