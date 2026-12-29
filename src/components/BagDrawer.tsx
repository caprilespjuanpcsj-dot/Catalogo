import { useEffect, useState } from 'react';
import { X, Plus, Minus, Trash2, Copy, Check, ShoppingBag, ShieldCheck, ArrowLeft } from 'lucide-react';
import { buildWhatsAppUrl, formatPrice, type ProductItem } from '../data/products';
import { ProductImage } from './ProductImage';
import { WhatsAppIcon } from './WhatsAppIcon';
import { trackEvent } from '../utils/analytics';
import { OrderFormSchema } from '../utils/validation';
import { submitCustomerOrder } from '../lib/catalogService';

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
  catalogProducts: ProductItem[];
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearBag: () => void;
  onOpenPrivacy: () => void;
}

export function BagDrawer({
  isOpen,
  items,
  catalogProducts,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearBag,
  onOpenPrivacy,
}: BagDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);
  const [removingKeys, setRemovingKeys] = useState<string[]>([]);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{ id: string; total: number } | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);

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
        setShowOrderForm(false);
        setOrderError(null);
        setAcceptedPrivacy(false);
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

  const handleSubmitOrder = async (event: React.FormEvent) => {
    event.preventDefault();
    setOrderError(null);

    if (!acceptedPrivacy) {
      setOrderError('Debes aceptar la Política de privacidad para registrar tu pedido.');
      return;
    }

    const parsed = OrderFormSchema.safeParse({
      customerName,
      customerEmail,
      customerPhone,
      customerAddress,
      notes,
    });

    if (!parsed.success) {
      setOrderError(parsed.error.issues[0]?.message ?? 'Verifica los campos del formulario.');
      return;
    }

    setOrderSubmitting(true);
    try {
      const result = await submitCustomerOrder(parsed.data, items, catalogProducts);
      setConfirmedOrder({ id: result.orderId, total: result.totalAmount });
      setShowOrderForm(false);
      setCustomerName('');
      setCustomerEmail('');
      setCustomerPhone('');
      setCustomerAddress('');
      setNotes('');
      setAcceptedPrivacy(false);
      onClearBag();
    } catch {
      setOrderError('No se pudo registrar el pedido en este momento. Intenta de nuevo o usa WhatsApp.');
    } finally {
      setOrderSubmitting(false);
    }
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
          {confirmedOrder ? (
            <div className="animate-bag-empty flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200">
                <Check className="h-6 w-6 stroke-[2.2]" aria-hidden="true" />
              </div>
              <p className="mt-4 text-base font-semibold text-[#0F172A] dark:text-white">
                Pedido registrado de forma privada
              </p>
              <p className="mt-2 max-w-[30ch] text-sm text-[#475569] dark:text-[#CACACA]">
                Solo el administrador autorizado puede ver tus datos de contacto y entrega.
              </p>
              <div className="mt-4 w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-4 py-3 text-xs dark:border-white/10 dark:bg-[#0F172A]">
                <p className="text-[#475569] dark:text-[#CACACA]">Referencia</p>
                <p className="mt-0.5 font-mono font-semibold text-[#0F172A] dark:text-white">
                  {confirmedOrder.id}
                </p>
                <p className="mt-1 font-semibold tabular-nums text-[#0F172A] dark:text-white">
                  Total: {formatPrice(confirmedOrder.total)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl border border-[#EAB308]/35 bg-[#FDE68A] px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#FCD34D] dark:border-transparent"
              >
                Volver al catálogo
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="animate-bag-empty flex h-full flex-col items-center justify-center py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#EAB308]/30 bg-[#FEF9C3] text-[#A16207] dark:border-[#FDE68A]/20 dark:bg-[#0F172A] dark:text-[#FDE68A]">
                <ShoppingBag className="h-6 w-6 stroke-[1.6]" aria-hidden="true" />
              </div>
              <p className="mt-4 text-sm font-medium text-[#0F172A] dark:text-white">Tu bolsa está vacía</p>
              <p className="mt-1 max-w-[26ch] text-sm text-[#475569] dark:text-[#CACACA]">
                Selecciona cualquier producto del catálogo para añadirlo aquí.
              </p>
            </div>
          ) : showOrderForm ? (
            <form onSubmit={handleSubmitOrder} className="animate-bag-item space-y-4 py-2">
              <button
                type="button"
                onClick={() => {
                  setShowOrderForm(false);
                  setOrderError(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A] dark:text-[#CACACA] dark:hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Volver a la bolsa</span>
              </button>

              <div className="flex items-start gap-2.5 rounded-xl border border-[#EAB308]/30 bg-[#FEF9C3]/60 px-3.5 py-2.5 text-xs text-[#713F12] dark:border-[#FDE68A]/25 dark:bg-[#0F172A] dark:text-[#FDE68A]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Tus datos se envían validados y privados. Nadie más puede consultar tu pedido.
                </span>
              </div>

              {orderError && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-200"
                >
                  {orderError}
                </p>
              )}

              <label className="block text-xs font-medium text-[#0F172A] dark:text-white">
                Nombre completo
                <input
                  type="text"
                  required
                  maxLength={100}
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-black/[0.12] bg-[#F5F5F7] px-3.5 text-sm text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0F172A] dark:text-white"
                />
              </label>

              <label className="block text-xs font-medium text-[#0F172A] dark:text-white">
                Correo electrónico
                <input
                  type="email"
                  required
                  maxLength={120}
                  autoComplete="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-black/[0.12] bg-[#F5F5F7] px-3.5 text-sm text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0F172A] dark:text-white"
                />
              </label>

              <label className="block text-xs font-medium text-[#0F172A] dark:text-white">
                Teléfono / WhatsApp
                <input
                  type="tel"
                  required
                  maxLength={25}
                  autoComplete="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-black/[0.12] bg-[#F5F5F7] px-3.5 text-sm text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0F172A] dark:text-white"
                />
              </label>

              <label className="block text-xs font-medium text-[#0F172A] dark:text-white">
                Dirección o punto de entrega
                <input
                  type="text"
                  required
                  maxLength={240}
                  autoComplete="street-address"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-black/[0.12] bg-[#F5F5F7] px-3.5 text-sm text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0F172A] dark:text-white"
                />
              </label>

              <label className="block text-xs font-medium text-[#0F172A] dark:text-white">
                Notas (opcional)
                <textarea
                  rows={2}
                  maxLength={400}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-black/[0.12] bg-[#F5F5F7] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#0F172A] dark:text-white"
                />
              </label>

              <label className="flex items-start gap-2.5 text-xs leading-snug text-[#475569] dark:text-[#CACACA]">
                <input
                  type="checkbox"
                  required
                  checked={acceptedPrivacy}
                  onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#EAB308]"
                />
                <span>
                  He leído y acepto la{' '}
                  <button
                    type="button"
                    onClick={onOpenPrivacy}
                    className="font-medium text-[#A16207] underline underline-offset-2 hover:opacity-80 dark:text-[#FDE68A]"
                  >
                    Política de privacidad
                  </button>{' '}
                  para gestionar este pedido.
                </span>
              </label>

              <button
                type="submit"
                disabled={orderSubmitting || !acceptedPrivacy}
                className="flex h-12 w-full items-center justify-center rounded-xl border border-[#EAB308]/35 bg-[#FDE68A] px-6 text-sm font-semibold text-[#0F172A] transition-all hover:bg-[#FCD34D] active:scale-[0.98] disabled:opacity-60 dark:border-transparent"
              >
                {orderSubmitting
                  ? 'Enviando pedido...'
                  : `Confirmar pedido · ${formatPrice(totalAmount)}`}
              </button>
            </form>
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

        {items.length > 0 && !showOrderForm && !confirmedOrder && (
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
              onClick={() => setShowOrderForm(true)}
              className="mt-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#EAB308]/35 bg-[#FDE68A] px-6 text-sm font-semibold text-[#0F172A] transition-all hover:bg-[#FCD34D] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none dark:border-transparent"
            >
              <ShieldCheck className="h-4 w-4 stroke-[2]" aria-hidden="true" />
              <span>Registrar pedido aquí</span>
            </button>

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
