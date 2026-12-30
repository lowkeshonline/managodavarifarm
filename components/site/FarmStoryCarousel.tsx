"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Pause, Play, Sprout } from "lucide-react";
import { formatMessage } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/format";

const SLIDE_DURATION_MS = 5000;

export function FarmStoryCarousel() {
  const { t } = useI18n();
  const slides = t.story.slides;
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const [paused, setPaused] = useState(false);
  const [cycle, setCycle] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const goTo = useCallback(
    (target: number) => {
      const next = ((target % slides.length) + slides.length) % slides.length;
      setDirection(next === (index - 1 + slides.length) % slides.length ? "prev" : "next");
      setIndex(next);
      setCycle((value) => value + 1);
    },
    [index, slides.length],
  );

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => {
      setDirection("next");
      setIndex((current) => (current + 1) % slides.length);
      setCycle((value) => value + 1);
    }, SLIDE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [index, cycle, paused, slides.length]);

  function togglePaused() {
    setPaused((value) => !value);
    setCycle((value) => value + 1);
  }

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null) return;
    const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    goTo(delta < 0 ? index + 1 : index - 1);
  }

  return (
    <div className="story-layout">
      <div
        className="story-card"
        role="region"
        aria-roledescription="carousel"
        aria-label={t.story.regionAria}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={() => {
          touchStartX.current = null;
        }}
      >
        <div className="story-main">
          <div className="story-card-top">
            <span className="eyebrow-pill eyebrow-pill-light">
              <Sprout size={15} aria-hidden="true" />
              {t.story.eyebrow}
            </span>
          </div>

          <div
            className={cn("story-slides", direction === "prev" && "is-prev")}
            aria-live={paused ? "polite" : "off"}
          >
            {slides.map((slide, slideIndex) => {
              const active = slideIndex === index;
              return (
                <article
                  key={slide.title}
                  className={cn("story-slide", active && "is-active")}
                  aria-hidden={!active}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={formatMessage(t.story.slideCounter, {
                    current: slideIndex + 1,
                    total: slides.length,
                  })}
                >
                  <h2 className="story-slide-title">{slide.title}</h2>
                  {slideIndex === slides.length - 1 ? (
                    <p className="story-slide-signature">{slide.text}</p>
                  ) : (
                    <p className="story-slide-text">{slide.text}</p>
                  )}
                </article>
              );
            })}
          </div>

          <div className="story-controls">
            <div className="story-dots" role="group" aria-label={t.story.dotsAria}>
              {slides.map((slide, slideIndex) => (
                <button
                  key={slide.title}
                  type="button"
                  className={cn("story-dot", slideIndex === index && "is-active")}
                  aria-label={formatMessage(t.story.chooseSlideAria, {
                    number: slideIndex + 1,
                    title: slide.title,
                  })}
                  aria-current={slideIndex === index ? "true" : undefined}
                  onClick={() => goTo(slideIndex)}
                />
              ))}
            </div>
            <div className="story-nav">
              <span className="story-slide-count" aria-hidden="true">
                <strong>{String(index + 1).padStart(2, "0")}</strong>
                <span> / {String(slides.length).padStart(2, "0")}</span>
              </span>
              <div className="story-actions">
                <button
                  type="button"
                  className="story-arrow"
                  aria-label={t.story.prevSlide}
                  onClick={() => goTo(index - 1)}
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="story-arrow story-play-toggle"
                  aria-label={paused ? t.story.playSlideshow : t.story.pauseSlideshow}
                  onClick={togglePaused}
                >
                  {paused ? (
                    <Play size={15} aria-hidden="true" />
                  ) : (
                    <Pause size={15} aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  className="story-arrow"
                  aria-label={t.story.nextSlide}
                  onClick={() => goTo(index + 1)}
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="story-founder">
          <Image
            src="/images/farm-story.jpg"
            alt=""
            fill
            sizes="(max-width: 860px) 100vw, 640px"
            className="story-founder-bg"
          />
          <div className="story-founder-wash" aria-hidden="true" />
          <div className="story-founder-photo">
            <Image
              src="/images/founder-sriram.png"
              alt={t.story.founderAlt}
              width={705}
              height={849}
              sizes="(max-width: 860px) 100vw, 640px"
              className="story-founder-img"
            />
          </div>
          <div className="story-founder-caption">
            <strong>{t.story.founderName}</strong>
            <span>{t.story.founderRole}</span>
          </div>
        </div>

        <div className="story-progress" aria-hidden="true">
          <span
            key={`${index}-${cycle}`}
            className={cn("story-progress-bar", paused && "is-paused")}
          />
        </div>
      </div>
    </div>
  );
}
