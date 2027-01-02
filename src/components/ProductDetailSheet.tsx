import { useEffect, useState } from 'react';
import { X, Check } from 'lucide-react';
import {
  formatPrice,
  getProductHighlight,
  type ProductItem,
  type ProductOption,
} from '../data/products';
import { ProductImage } from './ProductImage';
import { WhatsAppIcon } from './WhatsAppIcon';
import { trackEvent } from '../utils/analytics';

interface ProductDetailSheetProps {
  product: ProductItem | null;
  initialOptionId?: string;
  whatsappUrl: string;
  onClose: () => void;
  onAddToBag: (product: ProductItem, option: ProductOption) => void;
}

export function ProductDetailSheet({
  product,
  initialOptionId,
  whatsappUrl,
  onClose,
  onAddToBag,
}: ProductDetailSheetProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string>('');
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!product) return;
    setActiveImageIndex(0);
    setJustAdded(false);
    const matching = product.options.find((opt) => opt.id === initialOptionId);
    setSelectedOptionId(matching ? matching.id : product.options[0].id);
  }, [product, initialOptionId]);

  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [product, onClose]);

  if (!product) return null;

  const activeImage = product.gallery[activeImageIndex] ?? product.gallery[0];
  const activeOption =
    product.options.find((opt) => opt.id === selectedOptionId) ?? product.options[0];

  const handleAdd = () => {
    onAddToBag(product, activeOption);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-title"
    >
      <div
        className="animate-backdrop fixed inset-0 bg-black/45 backdrop-blur-[2px] dark:bg-black/65"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="animate-sheet-up relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-black/[0.08] bg-white text-[#0F172A] shadow-2xl md:max-h-[86vh] md:max-w-4xl md:rounded-2xl dark:border-white/10 dark:bg-[#1E293B] dark:text-white">
        {/* Mobile grab handle */}
        <div className="flex shrink-0 items-center justify-center pt-3 pb-1 md:hidden">
          <div className="h-1 w-10 rounded-full bg-black/15 dark:bg-white/25" aria-hidden="true" />
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-3 right-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.08] bg-white/95 text-[#0F172A] shadow-xs backdrop-blur-sm transition-colors hover:bg-[#F5F5F7] focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none md:top-5 md:right-5 md:h-10 md:w-10 dark:border-white/10 dark:bg-[#0F172A]/90 dark:text-white dark:hover:bg-[#0F172A]"
        >
          <X className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
        </button>

        <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12 md:overflow-hidden">
          {/* Gallery column */}
          <div className="bg-[#F5F5F7] p-5 md:col-span-7 md:flex md:flex-col md:justify-between md:p-8 dark:bg-[#0F172A]/60">
            <div
              className={`aspect-[4/3] w-full overflow-hidden rounded-xl border border-black/[0.06] md:aspect-square md:flex-1 dark:border-white/10 ${
                activeImage.bgClass ?? 'bg-white'
              }`}
            >
              <ProductImage
                src={activeImage.src}
                alt={activeImage.alt}
                fallbackLabel={product.title}
                loading="eager"
                className={`h-full w-full transition-opacity duration-200 ${
                  activeImage.fit === 'contain' ? 'object-contain p-4' : 'object-cover'
                }`}
              />
            </div>

            {product.gallery.length > 1 && (
              <div className="mt-4 flex items-center gap-3">
                {product.gallery.map((img, idx) => {
                  const isActive = idx === activeImageIndex;
                  return (
                    <button
                      key={img.src}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      aria-label={`Ver imagen ${idx + 1} de ${product.title}`}
                      className={`h-16 w-20 overflow-hidden rounded-lg transition-all focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none ${
                        img.bgClass ?? 'bg-white'
                      } ${
                        isActive
                          ? 'ring-2 ring-[#FDE68A] ring-offset-2 ring-offset-[#F5F5F7] dark:ring-offset-[#0F172A]'
                          : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      <ProductImage
                        src={img.src}
                        alt={img.alt}
                        className={`h-full w-full ${
                          img.fit === 'contain' ? 'object-contain p-1' : 'object-cover'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Details & action column */}
          <div className="flex flex-col justify-between p-6 md:col-span-5 md:overflow-y-auto md:p-8">
            <div>
              <p className="text-xs text-[#475569] dark:text-[#CACACA]">
                {(() => {
                  const highlight = getProductHighlight(product.id);
                  if (!highlight) return product.subtitleMeta;
                  return (
                    <>
                      <span
                        className={
                          highlight.tone === 'featured'
                            ? 'font-semibold text-[#A16207] dark:text-[#FDE68A]'
                            : 'font-semibold text-[#C2410C] dark:text-[#FDBA74]'
                        }
                      >
                        {highlight.label}
                      </span>
                      <span aria-hidden="true" className="mx-1.5 text-black/25 dark:text-white/30">
                        ·
                      </span>
                      <span>{product.subtitleMeta}</span>
                    </>
                  );
                })()}
              </p>
              <div className="mt-2 flex items-baseline justify-between gap-4">
                <h2
                  id="detail-title"
                  className="text-2xl font-semibold tracking-[-0.02em] text-[#0F172A] md:text-3xl dark:text-white"
                >
                  {product.title}
                </h2>
                <span className="shrink-0 text-2xl font-semibold tracking-[-0.02em] text-[#0F172A] tabular-nums dark:text-white">
                  {formatPrice(product.price)}
                </span>
              </div>
              <p className="mt-3 text-[15px] leading-relaxed text-[#475569] dark:text-[#CACACA]">
                {product.description}
              </p>

              {/* Feature checklist */}
              <ul className="mt-6 space-y-2.5 border-t border-black/[0.08] pt-5 dark:border-white/10">
                {product.checklist.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#0F172A] dark:text-white">
                    <span
                      className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#FDE68A] text-[#0F172A]"
                      aria-hidden="true"
                    >
                      <Check className="h-3 w-3 stroke-[2.6]" />
                    </span>
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>

              {/* Option / Color selector */}
              {product.options.length > 0 && (
                <div className="mt-6 border-t border-black/[0.08] pt-5 dark:border-white/10">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#475569] dark:text-[#CACACA]">
                      {product.id === 'wallet-magsafe' ? 'Color' : 'Presentación'}
                    </span>
                    <span className="font-medium text-[#0F172A] dark:text-white">{activeOption.label}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {product.options.map((opt) => {
                      const selected = opt.id === activeOption.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedOptionId(opt.id)}
                          className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-3.5 text-sm whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none md:min-h-[38px] ${
                            selected
                              ? 'border border-[#EAB308]/35 bg-[#FDE68A] font-semibold text-[#0F172A] dark:border-transparent'
                              : 'border border-black/[0.08] bg-[#F5F5F7] font-medium text-[#0F172A] hover:bg-[#EAEAEF] dark:border-white/10 dark:bg-[#0F172A] dark:text-[#CACACA] dark:hover:text-white'
                          }`}
                        >
                          {opt.swatchHex && (
                            <span
                              className={`h-3.5 w-3.5 rounded-full border ${
                                selected ? 'border-[#0F172A]/40' : 'border-black/15 dark:border-white/30'
                              }`}
                              style={{ backgroundColor: opt.swatchHex }}
                              aria-hidden="true"
                            />
                          )}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-7 flex flex-col gap-2.5 pb-safe md:pb-0">
              <button
                type="button"
                onClick={handleAdd}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#EAB308]/35 bg-[#FDE68A] px-6 text-sm font-semibold text-[#0F172A] transition-all hover:bg-[#FCD34D] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none dark:border-transparent dark:focus-visible:ring-offset-[#1E293B]"
              >
                {justAdded ? (
                  <>
                    <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                    <span>Añadido a la bolsa</span>
                  </>
                ) : (
                  <span>Añadir a la bolsa · {formatPrice(product.price)}</span>
                )}
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent('click_whatsapp', {
                    source: 'detail_sheet',
                    productId: product.id,
                    productTitle: product.title,
                  })
                }
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-6 text-sm font-medium text-white transition-all hover:bg-[#166534] active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none dark:focus-visible:ring-offset-[#1E293B]"
              >
                <WhatsAppIcon className="h-4.5 w-4.5" />
                <span>Pedir por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
