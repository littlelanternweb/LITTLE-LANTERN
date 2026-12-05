"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";

export function PosterCarousel({ posters }: { posters: any[] }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!posters || posters.length <= 1) return;
    const nextIndex = (currentIndex + 1) % posters.length;
    const img = new window.Image();
    img.src = posters[nextIndex].imageUrl;
  }, [posters, currentIndex]);

  useEffect(() => {
    if (!posters || posters.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % posters.length);
    }, posters[currentIndex].duration || 5000);
    return () => clearInterval(interval);
  }, [posters, currentIndex]);

  if (!posters || posters.length === 0) return null;

  return (
    <div className="relative w-full overflow-hidden bg-slate-50 flex items-center justify-center rounded-2xl">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          className="w-full flex justify-center"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={posters[currentIndex].imageUrl}
            alt={posters[currentIndex].title || "Advertising Poster"}
            decoding="async"
            fetchPriority={currentIndex === 0 ? "high" : "auto"}
            className="w-full h-auto max-h-[80vh] object-contain"
          />
        </motion.div>
      </AnimatePresence>

      {/* Dots Indicator */}
      {posters.length > 1 && (
        <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 z-10">
          {posters.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentIndex(i)}
              className={`w-2.5 h-2.5 rounded-full transition-all shadow-sm ${
                i === currentIndex ? "bg-primary w-8" : "bg-white/80 hover:bg-white"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
