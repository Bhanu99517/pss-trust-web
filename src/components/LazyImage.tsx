import React, { useState, useEffect, useRef } from 'react';
import { User } from 'lucide-react';

interface LazyImageProps {
  src: string;
  alt: string;
  className?: string;
  placeholderHeight?: string;
  style?: React.CSSProperties;
}

export default function LazyImage({ 
  src, 
  alt, 
  className = '', 
  placeholderHeight = '100%',
  style
}: LazyImageProps) {
  const [isIntersected, setIsIntersected] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!src) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsIntersected(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: '100px', // Start loading slightly before coming into view
      }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [src]);

  // If there is no src or it's an empty string, render a beautiful profile placeholder
  if (!src) {
    return (
      <div 
        className="w-full h-full min-h-[160px] flex flex-col items-center justify-center bg-slate-50 border border-slate-100 rounded-2xl p-4 text-slate-400 gap-2"
        style={style}
      >
        <User className="w-16 h-16 stroke-[1.5] text-slate-400" />
        <span className="text-xs font-medium text-slate-400 select-none">No Profile Photo</span>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef} 
      className={`relative overflow-hidden w-full h-full flex items-center justify-center`}
      style={{ minHeight: !isIntersected ? placeholderHeight : undefined, ...style }}
    >
      {/* Loading Spinner Placeholder (Visible before item is intersection-observed or until image fully loads) */}
      {(!isIntersected || !isLoaded) && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-50 border border-slate-100 rounded-xl">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-teal-700 rounded-full animate-spin"></div>
        </div>
      )}

      {/* Actual Image, loaded only after element enters the viewport area */}
      {isIntersected && (
        <img
          src={src}
          alt={alt}
          onLoad={() => setIsLoaded(true)}
          className={`${className} transition-opacity duration-500 ease-in-out ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          referrerPolicy="no-referrer"
          loading="lazy"
        />
      )}
    </div>
  );
}
