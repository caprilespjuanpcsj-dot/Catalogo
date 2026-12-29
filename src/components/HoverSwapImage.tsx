import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductImage } from './ProductImage';
import { trackEvent } from '../utils/analytics';

interface SwapImageSpec {
  src: string;
  alt: string;
  fit: 'contain' | 'cover';
  bgClass?: string;
}

interface HoverSwapImageProps {
  primary: SwapImageSpec;
  secondary?: SwapImageSpec;
  fallbackLabel?: string;
  containerClassName?: string;
  onImageClick?: () => void;
  clickAriaLabel?: string;
}

export function HoverSwapImage({
  primary,
  secondary,
  fallbackLabel,
  containerClassName = 'aspect-[4/3] w-full',
  onImageClick,
  clickAriaLabel,
}: HoverSwapImageProps) {
  const [activeIndex, setActiveIndex] = useState<0 | 1>(0);
  const [isHovered, setIsHovered] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const hasSecondary = Boolean(secondary);
  const showingSecondary = hasSecondary && (isHovered || activeIndex === 1);

  const toggleImage = (event?: React.MouseEvent) => {
    if (event) {
      event.stopPropagation();
    }
    if (!hasSecondary) return;
    setIsHovered(false);
    setActiveIndex((prev) => {
      const next = prev === 0 ? 1 : 0;
      trackEvent('swap_image', {
        productTitle: fallbackLabel,
        source: 'button',
      });
      return next;
    });
  };

  const handleTouchStart = (event: React.TouchEvent) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    if (!hasSecondary || touchStartX.current === null) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
    const deltaX = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) > 36) {
      setActiveIndex(deltaX < 0 ? 1 : 0);
      trackEvent('swap_image', {
        productTitle: fallbackLabel,
        source: 'swipe',
      });
    }
  };

  const handlePointerEnter = (event: React.PointerEvent) => {
    if (event.pointerType === 'mouse' && hasSecondary) {
      setIsHovered(true);
    }
  };

  const handlePointerLeave = (event: React.PointerEvent) => {
    if (event.pointerType === 'mouse') {
      setIsHovered(false);
    }
  };

  const bgClass = showingSecondary
    ? (secondary?.bgClass ?? primary.bgClass ?? 'bg-[#F5F5F7]')
    : (primary.bgClass ?? 'bg-[#F5F5F7]');

  return (
    <div
      className={`group/swap relative overflow-hidden rounded-2xl border border-black/[0.07] transition-colors duration-300 dark:border-white/10 ${bgClass} ${containerClassName}`}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Clickable image layer */}
      <div
        role={onImageClick ? 'button' : undefined}
        tabIndex={onImageClick ? 0 : undefined}
        aria-label={clickAriaLabel}
        onClick={onImageClick}
        onKeyDown={(e) => {
          if (onImageClick && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onImageClick();
          }
        }}
        className={`relative h-full w-full focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:ring-inset focus-visible:outline-none ${
          onImageClick ? 'cursor-pointer' : ''
        }`}
      >
        {/* Primary image */}
        <div
          className={`absolute inset-0 transition-opacity duration-300 ease-out ${
            showingSecondary ? 'opacity-0' : 'opacity-100'
          } ${primary.fit === 'contain' ? 'p-4 sm:p-5' : ''}`}
        >
          <ProductImage
            src={primary.src}
            alt={primary.alt}
            fallbackLabel={fallbackLabel}
            className={`h-full w-full ${
              primary.fit === 'contain' ? 'object-contain' : 'object-cover'
            }`}
          />
        </div>

        {/* Secondary hover / swipe image */}
        {secondary && (
          <div
            className={`absolute inset-0 transition-opacity duration-300 ease-out ${
              showingSecondary ? 'opacity-100' : 'pointer-events-none opacity-0'
            } ${secondary.fit === 'contain' ? 'p-4 sm:p-5' : ''}`}
            aria-hidden={!showingSecondary}
          >
            <ProductImage
              src={secondary.src}
              alt={secondary.alt}
              fallbackLabel={fallbackLabel}
              className={`h-full w-full ${
                secondary.fit === 'contain' ? 'object-contain' : 'object-cover'
              }`}
            />
          </div>
        )}
      </div>

      {/* Touch-friendly switcher controls (visible on mobile & subtle on desktop) */}
      {hasSecondary && (
        <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-10 flex items-center justify-between">
          {/* Minimal 2-dot indicator */}
          <div
            className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-[#0F172A]/75 px-2.5 py-1.5 backdrop-blur-sm"
            aria-hidden="true"
          >
            <span
              className={`h-1.5 rounded-full transition-all duration-200 ${
                !showingSecondary ? 'w-4 bg-white' : 'w-1.5 bg-white/40'
              }`}
            />
            <span
              className={`h-1.5 rounded-full transition-all duration-200 ${
                showingSecondary ? 'w-4 bg-white' : 'w-1.5 bg-white/40'
              }`}
            />
          </div>

          {/* Mobile/Touch arrow toggle button */}
          <button
            type="button"
            onClick={toggleImage}
            aria-label={
              showingSecondary ? 'Ver primera foto' : 'Ver segunda foto'
            }
            className="pointer-events-auto flex min-h-[40px] items-center gap-1 rounded-full border border-black/10 bg-white/95 px-3.5 text-[11px] font-semibold whitespace-nowrap text-[#0F172A] shadow-sm backdrop-blur-sm transition-colors hover:bg-white active:scale-95 focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none md:hidden dark:border-white/15 dark:bg-[#0F172A]/90 dark:text-white dark:hover:bg-[#1E293B]"
          >
            {showingSecondary ? (
              <>
                <ChevronLeft className="h-3.5 w-3.5 stroke-[2]" aria-hidden="true" />
                <span>Foto 1</span>
              </>
            ) : (
              <>
                <span>Foto 2</span>
                <ChevronRight className="h-3.5 w-3.5 stroke-[2]" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
