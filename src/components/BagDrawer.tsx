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

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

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
        className="animate-backdrop fixed inset-0 bg-black/35 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="animate-drawer-left relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-black/[0.08] px-6">
          <div className="flex items-baseline gap-2.5">
            <h2 id="bag-title" className="text-lg font-semibold tracking-tight text-[#111111]">
              Bolsa
            </h2>
            {totalUnits > 0 && (
              <span className="text-xs text-[#6E6E73] tabular-nums">
                {totalUnits} {totalUnits === 1 ? 'producto' : 'productos'}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar bolsa"
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#111111] transition-colors hover:bg-[#F5F5F7] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none md:h-10 md:w-10"
          >
            <X className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F5F7] text-[#6E6E73]">
                <ShoppingBag className="h-5 w-5 stroke-[1.5]" aria-hidden="true" />
              </div>
              <p className="mt-4 text-sm font-medium text-[#111111]">Tu bolsa está vacía</p>
              <p className="mt-1 max-w-[26ch] text-sm text-[#6E6E73]">
                Selecciona AirPods Pro 3, Wallet MagSafe o Cables C-Lightning para añadirlos aquí.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-black/[0.07]">
              {items.map((item) => (
                <li key={item.key} className="flex items-start gap-4 py-5">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-black/[0.06] bg-[#FAFAFB] p-1">
                    <ProductImage
                      src={item.image}
                      alt={`${item.title} ${item.optionLabel}`}
                      className="h-full w-full object-contain"
                    />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold text-[#111111]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#6E6E73]">
                          {item.optionLabel} · {formatPrice(item.price)} c/u
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.key)}
                        aria-label={`Quitar ${item.title}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#6E6E73] transition-colors hover:bg-[#F5F5F7] hover:text-[#111111] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none"
                      >
                        <Trash2 className="h-4 w-4 stroke-[1.6]" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.key, -1)}
                          aria-label={`Reducir cantidad de ${item.title}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F5F5F7] text-[#111111] transition-colors hover:bg-[#EAEAEF] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none"
                        >
                          <Minus className="h-3.5 w-3.5 stroke-[1.8]" aria-hidden="true" />
                        </button>
                        <span className="w-8 text-center text-sm font-medium text-[#111111] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.key, 1)}
                          aria-label={`Aumentar cantidad de ${item.title}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F5F5F7] text-[#111111] transition-colors hover:bg-[#EAEAEF] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none"
                        >
                          <Plus className="h-3.5 w-3.5 stroke-[1.8]" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-[#111111] tabular-nums">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="shrink-0 border-t border-black/[0.08] bg-white px-6 py-5 pb-safe">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-[#6E6E73]">Total ({totalUnits})</span>
              <span className="text-xl font-semibold tracking-tight text-[#111111] tabular-nums">
                {formatPrice(totalAmount)}
              </span>
            </div>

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
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-6 text-sm font-medium text-white transition-all hover:bg-[#166534] active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <WhatsAppIcon className="h-4.5 w-4.5" />
              <span>Pedir por WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleCopySummary}
              className="mt-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#F5F5F7] px-6 text-sm font-medium text-[#111111] transition-colors hover:bg-[#EAEAEF] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none"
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
              className="mt-2 flex h-9 w-full items-center justify-center rounded-lg text-xs font-medium text-[#6E6E73] transition-colors hover:bg-[#F5F5F7] hover:text-[#111111] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none"
            >
              Vaciar bolsa
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
