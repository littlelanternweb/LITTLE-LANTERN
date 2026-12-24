"use client";

import { useState, useMemo } from "react";
import {
  Image as ImageIcon,
  Video,
  Play,
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";

export function GalleryClient({ items }: { items: any[] }) {
  const [typeFilter, setTypeFilter] = useState<"ALL" | "IMAGE" | "VIDEO">("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((i) => i.category).filter(Boolean)));
    return ["ALL", ...unique];
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesType = typeFilter === "ALL" || item.type === typeFilter;
      const matchesCategory = categoryFilter === "ALL" || item.category === categoryFilter;
      return matchesType && matchesCategory;
    });
  }, [items, typeFilter, categoryFilter]);

  const activeItem = activeIndex !== null ? filteredItems[activeIndex] : null;

  const handlePrev = () => {
    if (activeIndex === null || filteredItems.length === 0) return;
    setActiveIndex((activeIndex - 1 + filteredItems.length) % filteredItems.length);
  };

  const handleNext = () => {
    if (activeIndex === null || filteredItems.length === 0) return;
    setActiveIndex((activeIndex + 1) % filteredItems.length);
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Moments at My Lantern
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900">
            Our Gallery
          </h1>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            Explore photos and videos from our Child &amp; Family Consultation Centre, workshops, and community sessions in Wandoor, Kerala.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm mb-8">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTypeFilter("ALL")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                typeFilter === "ALL"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter("IMAGE")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                typeFilter === "IMAGE"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Photos ({items.filter((i) => i.type === "IMAGE").length})
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter("VIDEO")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                typeFilter === "VIDEO"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              Videos ({items.filter((i) => i.type === "VIDEO").length})
            </button>
          </div>

          {categories.length > 2 && (
            <div className="flex flex-wrap justify-center gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    categoryFilter === cat
                      ? "bg-emerald-50 border-primary text-primary font-semibold"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {cat === "ALL" ? "All Categories" : cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Grid */}
        {filteredItems.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-2xl border border-slate-100 shadow-sm">
            <ImageIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-slate-900">No media yet</h3>
            <p className="text-sm text-slate-500 mt-1">
              Check back soon for new photos and videos from My Lantern.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => setActiveIndex(idx)}
                className="group bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-slate-900 overflow-hidden">
                  {item.type === "IMAGE" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.mediaUrl}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : item.thumbnailUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                        <div className="w-14 h-14 rounded-full bg-white/95 text-primary flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                          <Play className="w-6 h-6 fill-current ml-0.5" />
                        </div>
                      </div>
                    </>
                  ) : item.embedUrl ? (
                    <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-900 flex flex-col items-center justify-center gap-3 text-white">
                      <div className="w-14 h-14 rounded-full bg-primary text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                        <Play className="w-6 h-6 fill-current ml-0.5" />
                      </div>
                      <span className="text-xs font-medium text-slate-300 uppercase tracking-wider">
                        Play Video
                      </span>
                    </div>
                  ) : (
                    <div className="relative w-full h-full bg-black">
                      <video
                        src={item.mediaUrl}
                        preload="metadata"
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/25 group-hover:bg-black/35 transition-colors flex items-center justify-center">
                        <div className="w-14 h-14 rounded-full bg-white/95 text-primary flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                          <Play className="w-6 h-6 fill-current ml-0.5" />
                        </div>
                      </div>
                    </div>
                  )}

                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur text-slate-800 text-[11px] font-semibold shadow-sm">
                    {item.category}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-primary transition-colors line-clamp-1">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="text-sm text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox / Video Modal */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative w-full max-w-4xl bg-slate-950 rounded-2xl overflow-hidden shadow-2xl border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            {filteredItems.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center"
                  aria-label="Previous"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center"
                  aria-label="Next"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <div className="bg-black flex items-center justify-center">
              {activeItem.type === "IMAGE" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeItem.mediaUrl}
                  alt={activeItem.title}
                  className="max-h-[75vh] w-auto object-contain"
                />
              ) : activeItem.embedUrl ? (
                <div className="w-full aspect-video">
                  <iframe
                    src={activeItem.embedUrl}
                    title={activeItem.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                </div>
              ) : (
                <video
                  src={activeItem.mediaUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[75vh]"
                />
              )}
            </div>

            <div className="p-5 bg-slate-950 text-white border-t border-white/10">
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 rounded bg-primary/20 text-primary text-xs font-semibold">
                  {activeItem.category}
                </span>
              </div>
              <h3 className="text-lg font-bold">{activeItem.title}</h3>
              {activeItem.description && (
                <p className="text-sm text-slate-300 mt-1">{activeItem.description}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
