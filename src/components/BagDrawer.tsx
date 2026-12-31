import { useEffect, useState } from 'react';
import { X, Plus, Minus, Trash2, Copy, Check, ShoppingBag } from 'lucide-react';
import { buildWhatsAppUrl, formatPrice } from '../data/products';
import { ProductImage } from './ProductImage';
import { WhatsAppIcon } from './WhatsAppIcon';
import { trackEvent } from '../utils/analytics';

export interface BagLineItem {
  key: string;
  productId: string;
  title: string;
  optionLabel: string;
  image: string;
  price: number;
  quantity: number;
}

interface BagDrawerProps {
  isOpen: boolean;
  items: BagLineItem[];
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearBag: () => void;
}

export function BagDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearBag,
}: BagDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);
  const [removingKeys, setRemovingKeys] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      setIsClosing(false);
      return;
    }
    if (mounted) {
      setIsClosing(true);
      const timer = window.setTimeout(() => {
        setMounted(false);
        setIsClosing(false);
      }, 240);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, mounted]);

  useEffect(() => {
    if (!mounted) return;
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
  }, [mounted, onClose]);

  if (!mounted) return null;

  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const summaryText = [
    ...items.map(
      (item) =>
        `${item.quantity} × ${item.title} (${item.optionLabel}) — ${formatPrice(item.price * item.quantity)}`
    ),
    `Total: ${formatPrice(totalAmount)}`,
  ].join('\n');

  const whatsappUrl = buildWhatsAppUrl(`Hola, quiero hacer este pedido:\n${summaryText}`);

  const handleAnimatedRemove = (key: string) => {
    if (removingKeys.includes(key)) return;
    setRemovingKeys((prev) => [...prev, key]);
    window.setTimeout(() => {
      onRemoveItem(key);
      setRemovingKeys((prev) => prev.filter((k) => k !== key));
    }, 180);
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = summaryText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    trackEvent('copy_summary', {
      itemCount: totalUnits,
      totalAmount,
    });
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bag-title"
    >
      <div
        className={`fixed inset-0 bg-black/45 backdrop-blur-[3px] dark:bg-black/65 ${
          isClosing ? 'animate-backdrop-exit' : 'animate-backdrop'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`relative z-10 flex h-full w-full max-w-md flex-col border-l border-black/[0.08] bg-white text-[#0F172A] shadow-2xl dark:border-white/10 dark:bg-[#1E293B] dark:text-white ${
          isClosing ? 'animate-drawer-exit' : 'animate-drawer-left'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-black/[0.08] px-6 dark:border-white/10">
          <div className="flex items-baseline gap-2.5">
            <h2 id="bag-title" className="text-lg font-semibold tracking-tight text-[#0F172A] dark:text-white">
              Bolsa
            </h2>
            {totalUnits > 0 && (
              <span
                key={totalUnits}
                className="animate-qty-pop text-xs text-[#475569] tabular-nums dark:text-[#CACACA]"
              >
                {totalUnits} {totalUnits === 1 ? 'producto' : 'productos'}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar bolsa"
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#0F172A] transition-colors hover:bg-[#F5F5F7] active:scale-95 focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none md:h-10 md:w-10 dark:text-white dark:hover:bg-[#0F172A]"
          >
            <X className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="animate-bag-empty flex h-full flex-col items-center justify-center py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#EAB308]/30 bg-[#FEF9C3] text-[#A16207] dark:border-[#FDE68A]/20 dark:bg-[#0F172A] dark:text-[#FDE68A]">
                <ShoppingBag className="h-6 w-6 stroke-[1.6]" aria-hidden="true" />
              </div>
              <p className="mt-4 text-sm font-medium text-[#0F172A] dark:text-white">Tu bolsa está vacía</p>
              <p className="mt-1 max-w-[26ch] text-sm text-[#475569] dark:text-[#CACACA]">
                Selecciona cualquier producto del catálogo para añadirlo aquí.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-black/[0.07] dark:divide-white/[0.08]">
              {items.map((item, idx) => {
                const isRemoving = removingKeys.includes(item.key);
                return (
                  <li
                    key={item.key}
                    style={{
                      animationDelay: isRemoving ? '0ms' : `${50 + Math.min(idx, 6) * 45}ms`,
                    }}
                    className={`flex items-start gap-4 py-5 transition-all duration-200 ${
                      isRemoving
                        ? 'translate-y-1 scale-[0.97] opacity-0'
                        : 'animate-bag-item'
                    }`}
                  >
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-black/[0.06] bg-[#FAFAFB] p-1 dark:border-white/10">
                      <ProductImage
                        src={item.image}
                        alt={`${item.title} ${item.optionLabel}`}
                        className="h-full w-full object-contain"
                      />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-semibold text-[#0F172A] dark:text-white">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[#475569] dark:text-[#CACACA]">
                            {item.optionLabel} · {formatPrice(item.price)} c/u
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAnimatedRemove(item.key)}
                          aria-label={`Quitar ${item.title}`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#475569] transition-all hover:bg-[#F5F5F7] hover:text-[#0F172A] active:scale-90 focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none dark:text-[#CACACA] dark:hover:bg-[#0F172A] dark:hover:text-white"
                        >
                          <Trash2 className="h-4 w-4 stroke-[1.6]" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              item.quantity === 1
                                ? handleAnimatedRemove(item.key)
                                : onUpdateQuantity(item.key, -1)
                            }
                            aria-label={`Reducir cantidad de ${item.title}`}
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-black/[0.08] bg-[#F5F5F7] text-[#0F172A] transition-all hover:bg-[#EAEAEF] active:scale-90 focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none dark:border-white/10 dark:bg-[#0F172A] dark:text-white dark:hover:bg-[#334155]"
                          >
                            <Minus className="h-3.5 w-3.5 stroke-[1.8]" aria-hidden="true" />
                          </button>
                          <span
                            key={item.quantity}
                            className="animate-qty-pop w-8 text-center text-sm font-medium text-[#0F172A] tabular-nums dark:text-white"
                          >
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.key, 1)}
                            aria-label={`Aumentar cantidad de ${item.title}`}
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-black/[0.08] bg-[#F5F5F7] text-[#0F172A] transition-all hover:bg-[#EAEAEF] active:scale-90 focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none dark:border-white/10 dark:bg-[#0F172A] dark:text-white dark:hover:bg-[#334155]"
                          >
                            <Plus className="h-3.5 w-3.5 stroke-[1.8]" aria-hidden="true" />
                          </button>
                        </div>

                        <span
                          key={item.price * item.quantity}
                          className="animate-qty-pop text-sm font-semibold text-[#0F172A] tabular-nums dark:text-white"
                        >
                          {formatPrice(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="animate-bag-footer shrink-0 border-t border-black/[0.08] bg-white px-6 py-5 pb-safe dark:border-white/10 dark:bg-[#1E293B]">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-[#475569] dark:text-[#CACACA]">Total ({totalUnits})</span>
              <span
                key={totalAmount}
                className="animate-qty-pop text-xl font-semibold tracking-tight text-[#0F172A] tabular-nums dark:text-white"
              >
                {formatPrice(totalAmount)}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#475569] dark:text-[#CACACA]">
              Todos nuestros precios son calculados a la tasa BCV del día.
            </p>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackEvent('click_whatsapp', {
                  source: 'bag_drawer',
                  itemCount: totalUnits,
                  totalAmount,
                })
              }
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-6 text-sm font-medium text-white transition-all hover:bg-[#166534] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none dark:focus-visible:ring-offset-[#1E293B]"
            >
              <WhatsAppIcon className="h-4.5 w-4.5" />
              <span>Pedir por WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleCopySummary}
              className="mt-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-6 text-sm font-medium text-[#0F172A] transition-all hover:bg-[#EAEAEF] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none dark:border-white/10 dark:bg-[#0F172A] dark:text-white dark:hover:bg-[#334155]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 stroke-[2]" aria-hidden="true" />
                  <span>Resumen copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
                  <span>Copiar resumen</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClearBag}
              className="mt-2 flex h-9 w-full items-center justify-center rounded-lg text-xs font-medium text-[#475569] transition-colors hover:bg-[#F5F5F7] hover:text-[#0F172A] focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none dark:text-[#CACACA] dark:hover:bg-[#0F172A] dark:hover:text-white"
            >
              Vaciar bolsa
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
