"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Pause, Play, Sprout } from "lucide-react";
import { cn } from "@/lib/format";

const SLIDE_DURATION_MS = 5000;

const STORY_SLIDES = [
  {
    title: "It all started in Kakinada.",
    text: "I was born and raised in Kakinada, Andhra Pradesh. Growing up here gave me a deep connection to our people, our food and our roots.",
  },
  {
    title: "From Bengaluru to the Godavari.",
    text: "After completing my B.Tech at Aditya University, Surampalem, I moved to Bengaluru to work in the IT industry. But I always wanted to build something of my own, closer to home.",
  },
  {
    title: "Choosing passion over a corporate career.",
    text: "I left my IT job to start Mana Godavari Farm. My vision was simple: connect with trusted local poultry farms and bring fresh, quality eggs directly to families at honest, affordable prices.",
  },
  {
    title: "Good eggs. Fair prices. Honest relationships.",
    text: "We work with selected farm partners to source fresh, quality eggs at competitive prices. My goal is to make good-quality eggs accessible to every household across our community.",
  },
  {
    title: "Thank you for being part of our journey.",
    text: "— Sriram",
    signature: true,
  },
] as const;

export function FarmStoryCarousel() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const [paused, setPaused] = useState(false);
  const [cycle, setCycle] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const goTo = useCallback(
    (target: number) => {
      const next = ((target % STORY_SLIDES.length) + STORY_SLIDES.length) % STORY_SLIDES.length;
      setDirection(next === (index - 1 + STORY_SLIDES.length) % STORY_SLIDES.length ? "prev" : "next");
      setIndex(next);
      setCycle((value) => value + 1);
    },
    [index],
  );

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => {
      setDirection("next");
      setIndex((current) => (current + 1) % STORY_SLIDES.length);
      setCycle((value) => value + 1);
    }, SLIDE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [index, cycle, paused]);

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
        aria-label="Our farm story"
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
              Our Farm Story
            </span>
          </div>

          <div
            className={cn("story-slides", direction === "prev" && "is-prev")}
            aria-live={paused ? "polite" : "off"}
          >
            {STORY_SLIDES.map((slide, slideIndex) => {
              const active = slideIndex === index;
              return (
                <article
                  key={slide.title}
                  className={cn("story-slide", active && "is-active")}
                  aria-hidden={!active}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${slideIndex + 1} of ${STORY_SLIDES.length}`}
                >
                  <h2 className="story-slide-title">{slide.title}</h2>
                  {"signature" in slide ? (
                    <p className="story-slide-signature">{slide.text}</p>
                  ) : (
                    <p className="story-slide-text">{slide.text}</p>
                  )}
                </article>
              );
            })}
          </div>

          <div className="story-controls">
            <div className="story-dots" role="group" aria-label="Choose a story slide">
              {STORY_SLIDES.map((slide, slideIndex) => (
                <button
                  key={slide.title}
                  type="button"
                  className={cn("story-dot", slideIndex === index && "is-active")}
                  aria-label={`Show slide ${slideIndex + 1}: ${slide.title}`}
                  aria-current={slideIndex === index ? "true" : undefined}
                  onClick={() => goTo(slideIndex)}
                />
              ))}
            </div>
            <div className="story-nav">
              <span className="story-slide-count" aria-hidden="true">
                <strong>{String(index + 1).padStart(2, "0")}</strong>
                <span> / {String(STORY_SLIDES.length).padStart(2, "0")}</span>
              </span>
              <div className="story-actions">
                <button
                  type="button"
                  className="story-arrow"
                  aria-label="Previous slide"
                  onClick={() => goTo(index - 1)}
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="story-arrow story-play-toggle"
                  aria-label={paused ? "Play slideshow" : "Pause slideshow"}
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
                  aria-label="Next slide"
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
              alt="Sriram, founder of Mana Godavari Farm"
              width={705}
              height={849}
              sizes="(max-width: 860px) 100vw, 640px"
              className="story-founder-img"
            />
          </div>
          <div className="story-founder-caption">
            <strong>Sriram</strong>
            <span>Founder, Mana Godavari Farm</span>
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
