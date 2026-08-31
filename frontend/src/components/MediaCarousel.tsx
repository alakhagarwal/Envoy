"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { EventMedia } from "@/lib/api";

/**
 * Accepts watch/share/embed/shorts links — and even a whole <iframe> embed
 * snippet pasted by mistake — and returns the YouTube video ID.
 */
function extractYouTubeId(rawUrl: string): string | null {
  const srcMatch = rawUrl.match(/src=["']([^"']+)["']/i);
  const url = srcMatch ? srcMatch[1] : rawUrl;
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([^&?#/]+)/);
  return m ? m[1] : null;
}

function toEmbedUrl(url: string): string {
  const id = extractYouTubeId(url);
  if (id) return `https://www.youtube-nocookie.com/embed/${id}`;
  return url;
}

function usePerView() {
  const [perView, setPerView] = useState(1);
  useEffect(() => {
    const compute = () => {
      const w = window.innerWidth;
      setPerView(w >= 1024 ? 5 : w >= 768 ? 3 : 1);
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);
  return perView;
}

export function PhotoCarousel({ photos }: { photos: EventMedia[] }) {
  const perView = usePerView();
  const [idx, setIdx] = useState(0);
  const maxIdx = Math.max(0, photos.length - perView);

  useEffect(() => {
    setIdx((i) => Math.min(i, maxIdx));
  }, [maxIdx]);

  if (photos.length === 0) return null;

  return (
    <div className="relative">
      <div className="-mx-1 overflow-hidden">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${(idx * 100) / perView}%)` }}
        >
          {photos.map((photo, i) => (
            <div
              key={photo.id}
              // Widths mirror usePerView breakpoints (1 / 3 / 5) but live in CSS,
              // so tiles are correctly sized even before JS hydrates.
              className="min-w-0 w-full shrink-0 px-1 md:w-1/3 lg:w-1/5"
            >
              <div className="group relative aspect-video overflow-hidden rounded-lg bg-navy/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={photo.caption || `Photo ${i + 1}`}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {photo.caption && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 opacity-100 md:opacity-0 md:transition-opacity md:duration-200 md:group-hover:opacity-100">
                    <p className="truncate text-xs text-white">{photo.caption}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {maxIdx > 0 && (
        <>
          <button
            type="button"
            aria-label="Previous photos"
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
            disabled={idx === 0}
            className="absolute left-1 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1.5 text-navy shadow-md transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next photos"
            onClick={() => setIdx((i) => Math.min(maxIdx, i + 1))}
            disabled={idx === maxIdx}
            className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1.5 text-navy shadow-md transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

        </>
      )}
    </div>
  );
}

export function VideoCarousel({ videos }: { videos: EventMedia[] }) {
  const perView = usePerView();
  const [idx, setIdx] = useState(0);
  const maxIdx = Math.max(0, videos.length - perView);

  useEffect(() => {
    setIdx((i) => Math.min(i, maxIdx));
  }, [maxIdx]);

  if (videos.length === 0) return null;

  return (
    <div className="relative">
      <div className="-mx-1 overflow-hidden">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${(idx * 100) / perView}%)` }}
        >
          {videos.map((video, i) => (
            <div key={video.id} className="min-w-0 w-full shrink-0 px-1 md:w-1/3">
              <div className="relative aspect-video overflow-hidden rounded-lg border border-navy/10 bg-navy shadow-sm">
                <iframe
                  src={toEmbedUrl(video.url)}
                  title={video.caption || `Video ${i + 1}`}
                  className="h-full w-full"
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              {video.caption && <p className="mt-1 truncate text-xs text-navy/60">{video.caption}</p>}
            </div>
          ))}
        </div>
      </div>

      {maxIdx > 0 && (
        <>
          <button
            type="button"
            aria-label="Previous videos"
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
            disabled={idx === 0}
            className="absolute left-1 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1.5 text-navy shadow-md transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next videos"
            onClick={() => setIdx((i) => Math.min(maxIdx, i + 1))}
            disabled={idx === maxIdx}
            className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1.5 text-navy shadow-md transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}
    </div>
  );
}
