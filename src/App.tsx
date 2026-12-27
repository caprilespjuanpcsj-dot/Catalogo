import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Cable,
  Check,
  Headphones,
  Home,
  Phone,
  Plug,
  Plus,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import {
  HERO_SHOWCASE,
  PRODUCTS,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
  buildBagWhatsAppUrl,
  formatPrice,
  type ProductId,
  type ProductItem,
  type ProductOption,
} from './data/products';
import { ProductImage } from './components/ProductImage';
import { HoverSwapImage } from './components/HoverSwapImage';
import { ProductDetailSheet } from './components/ProductDetailSheet';
import { BagDrawer, type BagLineItem } from './components/BagDrawer';
import { WhatsAppIcon } from './components/WhatsAppIcon';
import { LegalModal, type LegalTab } from './components/LegalModal';
import { trackEvent } from './utils/analytics';

const BAG_STORAGE_KEY = 'minimal_catalog_bag_v3';
const BASE_TITLE = 'Catálogo';

type FilterValue = 'todos' | ProductId;

const FILTER_TABS: { value: FilterValue; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'airpods-pro-3', label: 'AirPods Pro 3' },
  { value: 'wallet-magsafe', label: 'Wallet MagSafe' },
  { value: 'cables-c-lightning', label: 'C-Lightning' },
  { value: 'cable-mallado-60w', label: 'Cable 60W' },
  { value: 'adaptador-20w', label: 'Adaptador 20W' },
];

function MinimalMark() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 22 22"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-[#111111]"
    >
      <rect x="2" y="2" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="11" cy="11" r="2.2" fill="currentColor" />
    </svg>
  );
}

function loadInitialBag(): BagLineItem[] {
  try {
    const raw = window.localStorage.getItem(BAG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BagLineItem =>
        item &&
        typeof item.key === 'string' &&
        typeof item.productId === 'string' &&
        typeof item.title === 'string' &&
        typeof item.optionLabel === 'string' &&
        typeof item.image === 'string' &&
        typeof item.price === 'number' &&
        typeof item.quantity === 'number' &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [activeFilter, setActiveFilter] = useState<FilterValue>('todos');
  const [activeNav, setActiveNav] = useState<'inicio' | ProductId>('inicio');
  const [selectedOptions, setSelectedOptions] = useState<Record<ProductId, string>>({
    'airpods-pro-3': PRODUCTS[0].options[0].id,
    'wallet-magsafe': PRODUCTS[1].options[0].id,
    'cables-c-lightning': PRODUCTS[2].options[0].id,
    'cable-mallado-60w': PRODUCTS[3].options[0].id,
    'adaptador-20w': PRODUCTS[4].options[0].id,
  });
  const [detailProduct, setDetailProduct] = useState<ProductItem | null>(null);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [bagItems, setBagItems] = useState<BagLineItem[]>(loadInitialBag);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bagItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [bagItems]);

  useEffect(() => {
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = canonicalUrl;
  }, []);

  useEffect(() => {
    if (detailProduct) {
      document.title = `${detailProduct.title} ($${detailProduct.price}) · Catálogo`;
      trackEvent('view_product', {
        productId: detailProduct.id,
        productTitle: detailProduct.title,
        price: detailProduct.price,
      });
    } else if (activeFilter !== 'todos') {
      const selected = PRODUCTS.find((p) => p.id === activeFilter);
      document.title = selected ? `${selected.title} ($${selected.price})` : BASE_TITLE;
    } else {
      document.title = BASE_TITLE;
    }
  }, [detailProduct, activeFilter]);

  useEffect(() => {
    const sectionIds: ('inicio' | ProductId)[] = [
      'inicio',
      'airpods-pro-3',
      'wallet-magsafe',
      'cables-c-lightning',
      'cable-mallado-60w',
      'adaptador-20w',
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          const id = visible[0].target.id as 'inicio' | ProductId;
          if (sectionIds.includes(id)) {
            setActiveNav(id);
          }
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.clearTimeout((window as Window & { __catalogToastTimer?: number }).__catalogToastTimer);
    (window as Window & { __catalogToastTimer?: number }).__catalogToastTimer = window.setTimeout(
      () => setToastMessage(null),
      2000
    );
  };

  const handleAddToBag = (product: ProductItem, option?: ProductOption) => {
    const chosenOption =
      option ??
      product.options.find((opt) => opt.id === selectedOptions[product.id]) ??
      product.options[0];
    const key = `${product.id}::${chosenOption.id}`;

    setBagItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          title: product.title,
          optionLabel: chosenOption.label,
          image: product.primaryImage,
          price: product.price,
          quantity: 1,
        },
      ];
    });

    trackEvent('add_to_bag', {
      productId: product.id,
      productTitle: product.title,
      option: chosenOption.label,
      price: product.price,
    });
    showToast(`${product.title} añadido a la bolsa`);
  };

  const handleUpdateQuantity = (key: string, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    const removed = bagItems.find((item) => item.key === key);
    if (removed) {
      trackEvent('remove_from_bag', {
        productId: removed.productId,
        productTitle: removed.title,
        price: removed.price,
      });
    }
    setBagItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleClearBag = () => {
    setBagItems([]);
  };

  const filteredProducts =
    activeFilter === 'todos'
      ? PRODUCTS
      : PRODUCTS.filter((product) => product.id === activeFilter);

  const totalBagCount = bagItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalBagAmount = bagItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const bagPreviewText =
    bagItems.length === 0
      ? 'Bolsa vacía · añade productos'
      : bagItems.length === 1
        ? `${bagItems[0].quantity} × ${bagItems[0].title}`
        : `${totalBagCount} productos seleccionados`;
  const bagWhatsAppUrl = buildBagWhatsAppUrl(bagItems);

  return (
    <div className="min-h-screen overflow-x-clip bg-white text-[#111111]">
      {/* Sticky Top Header (Desktop 3-zone / Mobile compact) */}
      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-[52px] max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 md:h-16 lg:px-10">
          {/* Zone 1: Minimal geometric mark only (no names) */}
          <a
            href="#inicio"
            aria-label="Inicio"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-start whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none md:min-w-0"
          >
            <MinimalMark />
          </a>

          {/* Zone 2: Clean single-line product links (Desktop) */}
          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-5 md:flex lg:gap-7"
          >
            <a
              href="#inicio"
              className={`border-b py-1 text-sm whitespace-nowrap shrink-0 transition-colors focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none ${
                activeNav === 'inicio'
                  ? 'border-[#111111] font-medium text-[#111111]'
                  : 'border-transparent text-[#6E6E73] hover:border-black/25 hover:text-[#111111]'
              }`}
            >
              Inicio
            </a>
            {PRODUCTS.map((product) => (
              <a
                key={product.id}
                href={`#${product.id}`}
                className={`border-b py-1 text-sm whitespace-nowrap shrink-0 transition-colors focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none ${
                  activeNav === product.id
                    ? 'border-[#111111] font-medium text-[#111111]'
                    : 'border-transparent text-[#6E6E73] hover:border-black/25 hover:text-[#111111]'
                }`}
              >
                {product.navLabel}
              </a>
            ))}
          </nav>

          {/* Zone 3: Single primary action (Bag) */}
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => setIsBagOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#111111] px-4 text-xs font-medium whitespace-nowrap shrink-0 text-white transition-colors hover:bg-[#2C2C2E] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 focus-visible:outline-none md:min-h-[38px]"
            >
              <ShoppingBag className="h-3.5 w-3.5 stroke-[1.9]" aria-hidden="true" />
              <span>Bolsa</span>
              {totalBagCount > 0 && (
                <span className="border-l border-white/25 pl-2 tabular-nums">
                  {totalBagCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="pb-32 md:pb-24">
        {/* Section 1: Minimalist Editorial Hero featuring all 3 real product photos */}
        <section
          id="inicio"
          className="scroll-mt-16 px-4 pt-10 pb-14 sm:px-6 md:pt-16 md:pb-24 lg:px-10"
        >
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end md:gap-12">
              <div className="max-w-2xl">
                <h1
                  className="text-balance font-semibold tracking-[-0.03em] text-[#111111]"
                  style={{ fontSize: 'clamp(2.25rem, 4.5vw, 3.75rem)', lineHeight: 1.06 }}
                >
                  Catálogo
                </h1>
                <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-[#6E6E73] md:mt-5 md:text-base">
                  AirPods Pro 3, Wallet MagSafe, Cables y Adaptador de 20W. Productos sellados y certificados.
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-5">
                <a
                  href="#coleccion"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#111111] px-5 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-[#2C2C2E] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <span>Ver colección</span>
                  <ArrowRight className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => setIsBagOpen(true)}
                  className="min-h-[44px] border-b border-transparent text-sm font-medium whitespace-nowrap text-[#111111] transition-colors hover:border-[#111111] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none"
                >
                  Abrir bolsa
                </button>
              </div>
            </div>

            {/* Real 5-product photographic showcase */}
            <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 md:mt-12 lg:grid-cols-5 lg:gap-4">
              {HERO_SHOWCASE.map((item, index) => (
                <a
                  key={item.productId}
                  href={`#${item.productId}`}
                  className={`group flex flex-col overflow-hidden rounded-2xl border border-black/[0.06] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none ${item.bgClass} ${
                    index === HERO_SHOWCASE.length - 1 ? 'col-span-2 sm:col-span-1' : ''
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden">
                    <div
                      className={`absolute inset-0 transition-opacity duration-300 ease-out ${
                        item.hoverSrc ? 'md:group-hover:opacity-0' : ''
                      } ${item.fit === 'contain' ? 'p-2 sm:p-4 md:p-6' : ''}`}
                    >
                      <ProductImage
                        src={item.src}
                        alt={item.alt}
                        fallbackLabel={item.title}
                        loading="eager"
                        fetchPriority="high"
                        className={`h-full w-full ${
                          item.fit === 'contain' ? 'object-contain' : 'object-cover'
                        }`}
                      />
                    </div>
                    {item.hoverSrc && (
                      <div
                        className={`pointer-events-none absolute inset-0 hidden opacity-0 transition-opacity duration-300 ease-out md:block md:group-hover:opacity-100 ${
                          item.hoverFit === 'contain' ? 'p-4 md:p-6' : ''
                        }`}
                        aria-hidden="true"
                      >
                        <ProductImage
                          src={item.hoverSrc}
                          alt={item.hoverAlt ?? item.alt}
                          className={`h-full w-full ${
                            item.hoverFit === 'contain' ? 'object-contain' : 'object-cover'
                          }`}
                        />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-center justify-center gap-0.5 border-t border-black/[0.05] bg-white/85 px-2.5 py-2.5 text-center sm:flex-row sm:justify-between sm:px-4 sm:py-3">
                    <span className="block truncate text-[11px] font-medium text-[#111111] sm:text-xs">
                      {item.title}
                    </span>
                    <span className="text-[11px] font-semibold text-[#111111] tabular-nums sm:text-xs">
                      {formatPrice(item.price)}
                    </span>
                  </div>
                </a>
              ))}
            </div>

            {/* Quiet unboxed trust strip */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-black/[0.06] pt-6 text-xs text-[#55555A] sm:justify-between md:mt-10 md:text-[13px]">
              <span>Productos sellados</span>
              <span aria-hidden="true" className="hidden text-black/20 sm:inline">·</span>
              <span>Fotos reales</span>
              <span aria-hidden="true" className="hidden text-black/20 sm:inline">·</span>
              <span>Atención por WhatsApp</span>
              <span aria-hidden="true" className="hidden text-black/20 sm:inline">·</span>
              <span>Confirmación antes de pagar</span>
            </div>
          </div>
        </section>

        {/* Section 2: Featured Product Grid */}
        <section
          id="coleccion"
          className="scroll-mt-16 border-t border-black/[0.06] px-4 py-14 sm:px-6 md:py-24 lg:px-10"
        >
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#111111] md:text-3xl">
                  Colección
                </h2>
                <p className="mt-1.5 text-sm text-[#6E6E73]">
                  Selecciona cualquier producto para ver sus fotos y detalles.
                </p>
              </div>

              {/* Interactive segmented filter bar */}
              <div
                role="tablist"
                aria-label="Filtrar productos"
                className="-mx-4 flex items-center gap-1 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 md:rounded-lg md:bg-[#F5F5F7] md:p-1 md:pb-1"
              >
                {FILTER_TABS.map((tab) => {
                  const isActive = activeFilter === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setActiveFilter(tab.value);
                        trackEvent('filter_category', { source: tab.value });
                      }}
                      className={`min-h-[40px] rounded-md px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-all focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none md:min-h-[34px] ${
                        isActive
                          ? 'bg-[#111111] text-white md:bg-white md:text-[#111111] md:shadow-xs'
                          : 'bg-[#F5F5F7] text-[#6E6E73] hover:text-[#111111] md:bg-transparent'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className={`mt-8 grid gap-8 md:mt-12 ${
                filteredProducts.length === 1
                  ? 'grid-cols-1 md:max-w-lg'
                  : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'
              }`}
            >
              {filteredProducts.map((product) => {
                const currentOptionId = selectedOptions[product.id];
                const currentOption =
                  product.options.find((opt) => opt.id === currentOptionId) ??
                  product.options[0];

                return (
                  <article key={product.id} className="group flex flex-col">
                    <HoverSwapImage
                      primary={{
                        src: product.primaryImage,
                        alt:
                          product.gallery.find((g) => g.src === product.primaryImage)?.alt ??
                          product.title,
                        fit: product.primaryFit,
                        bgClass: product.primaryBgClass,
                      }}
                      secondary={
                        product.hoverImage
                          ? {
                              src: product.hoverImage,
                              alt:
                                product.gallery.find((g) => g.src === product.hoverImage)
                                  ?.alt ?? `Foto real de ${product.title}`,
                              fit: product.hoverFit ?? 'cover',
                              bgClass: product.hoverBgClass,
                            }
                          : undefined
                      }
                      fallbackLabel={product.title}
                      containerClassName="aspect-[4/3] w-full"
                      onImageClick={() => setDetailProduct(product)}
                      clickAriaLabel={`Ver detalles de ${product.title}`}
                    />

                    <div className="mt-5 flex flex-1 flex-col">
                      <p className="text-xs text-[#6E6E73]">{product.subtitleMeta}</p>
                      <div className="mt-1.5 flex items-baseline justify-between gap-3">
                        <h3 className="text-xl font-semibold tracking-[-0.015em] text-[#111111]">
                          {product.title}
                        </h3>
                        <span className="shrink-0 text-lg font-semibold text-[#111111] tabular-nums">
                          {formatPrice(product.price)}
                        </span>
                      </div>
                      <p className="mt-2 mb-5 text-sm leading-relaxed text-[#6E6E73]">
                        {product.summary}
                      </p>

                      <div className="mt-auto flex items-center justify-between gap-4 border-t border-black/[0.07] pt-4">
                        <button
                          type="button"
                          onClick={() => setDetailProduct(product)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium whitespace-nowrap text-[#111111] transition-opacity hover:opacity-70 focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none"
                        >
                          <span>Ver detalles</span>
                          <ArrowRight className="h-3.5 w-3.5 stroke-[1.8]" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleAddToBag(product, currentOption)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#F5F5F7] px-3.5 text-xs font-medium whitespace-nowrap text-[#111111] transition-colors hover:bg-[#111111] hover:text-white focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none"
                        >
                          <Plus className="h-3.5 w-3.5 stroke-[2]" aria-hidden="true" />
                          <span>Añadir</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 3: Individual Editorial Showcases with exact descriptions & real photos */}
        <div className="border-t border-black/[0.06]">
          {PRODUCTS.map((product, index) => {
            const isReversed = index % 2 === 1;
            const currentOptionId = selectedOptions[product.id];
            const currentOption =
              product.options.find((opt) => opt.id === currentOptionId) ??
              product.options[0];

            return (
              <section
                key={product.id}
                id={product.id}
                className="scroll-mt-16 border-b border-black/[0.06] px-4 py-14 sm:px-6 md:py-24 lg:px-10"
              >
                <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-8 md:grid-cols-12 md:gap-12 lg:gap-16">
                  {/* Real Product Photo panel with desktop hover swap & mobile switcher */}
                  <div
                    className={`md:col-span-6 ${
                      isReversed ? 'md:order-2' : 'md:order-1'
                    }`}
                  >
                    <HoverSwapImage
                      primary={{
                        src: product.editorialImage,
                        alt:
                          product.gallery.find((g) => g.src === product.editorialImage)?.alt ??
                          product.title,
                        fit: product.editorialFit,
                        bgClass: product.editorialBgClass,
                      }}
                      secondary={
                        product.editorialHoverImage
                          ? {
                              src: product.editorialHoverImage,
                              alt:
                                product.gallery.find(
                                  (g) => g.src === product.editorialHoverImage
                                )?.alt ?? `Foto real de ${product.title}`,
                              fit: product.editorialHoverFit ?? 'cover',
                              bgClass: product.editorialHoverBgClass,
                            }
                          : undefined
                      }
                      fallbackLabel={product.title}
                      containerClassName="aspect-[4/5] w-full sm:aspect-[4/3] md:h-full md:min-h-[460px]"
                      onImageClick={() => setDetailProduct(product)}
                      clickAriaLabel={`Ver fotos de ${product.title}`}
                    />
                  </div>

                  {/* Description, Checklist & Action panel */}
                  <div
                    className={`flex flex-col justify-between md:col-span-6 ${
                      isReversed ? 'md:order-1' : 'md:order-2'
                    }`}
                  >
                    <div>
                      <p className="text-xs text-[#6E6E73]">{product.subtitleMeta}</p>
                      <div className="mt-2 flex items-baseline justify-between gap-4">
                        <h2 className="text-3xl font-semibold tracking-[-0.025em] text-[#111111] md:text-[2.25rem] md:leading-[1.12]">
                          {product.title}
                        </h2>
                        <span className="shrink-0 text-2xl font-semibold tracking-[-0.02em] text-[#111111] tabular-nums md:text-[1.75rem]">
                          {formatPrice(product.price)}
                        </span>
                      </div>
                      <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-[#424245]">
                        {product.description}
                      </p>

                      {/* Color / Option display */}
                      {product.id === 'wallet-magsafe' && (
                        <div className="mt-6 flex items-center gap-2.5 text-sm">
                          <span className="text-[#6E6E73]">Color disponible:</span>
                          <span className="inline-flex items-center gap-2 font-medium text-[#111111]">
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-black/15"
                              style={{ backgroundColor: '#1F314D' }}
                              aria-hidden="true"
                            />
                            Azul
                          </span>
                        </div>
                      )}

                      {/* Exact user checklist rendered cleanly */}
                      <ul className="mt-7 divide-y divide-black/[0.06] border-t border-b border-black/[0.06]">
                        {product.checklist.map((item) => (
                          <li
                            key={item}
                            className="flex items-center gap-3 py-3 text-[15px] text-[#111111]"
                          >
                            <span
                              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white"
                              aria-hidden="true"
                            >
                              <Check className="h-3 w-3 stroke-[2.6]" />
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      {/* Option selector if multiple options exist */}
                      {product.options.length > 1 && (
                        <div className="mt-6">
                          <div className="flex flex-wrap gap-2">
                            {product.options.map((opt) => {
                              const selected = opt.id === currentOption.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() =>
                                    setSelectedOptions((prev) => ({
                                      ...prev,
                                      [product.id]: opt.id,
                                    }))
                                  }
                                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none ${
                                    selected
                                      ? 'bg-[#111111] text-white'
                                      : 'bg-[#F5F5F7] text-[#111111] hover:bg-[#EAEAEF]'
                                  }`}
                                >
                                  {opt.swatchHex && (
                                    <span
                                      className={`h-3 w-3 rounded-full border ${
                                        selected ? 'border-white/50' : 'border-black/15'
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

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleAddToBag(product, currentOption)}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-[#111111] px-5 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-[#2C2C2E] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 focus-visible:outline-none sm:flex-none"
                      >
                        Añadir · {formatPrice(product.price)}
                      </button>
                      <a
                        href={bagWhatsAppUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackEvent('click_whatsapp', {
                            source: 'editorial_section',
                            productId: product.id,
                            productTitle: product.title,
                          })
                        }
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-[#166534] focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 focus-visible:outline-none"
                      >
                        <WhatsAppIcon className="h-4 w-4" />
                        <span>WhatsApp</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setDetailProduct(product)}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#F5F5F7] px-4 text-sm font-medium whitespace-nowrap text-[#111111] transition-colors hover:bg-[#EAEAEF] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none"
                      >
                        Ver fotos
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </main>

      {/* Ultra-minimal Footer (product links, legal info, WhatsApp number, zero names) */}
      <footer className="border-t border-black/[0.06] px-4 py-10 pb-36 sm:px-6 md:pb-28 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#55555A]">
            {PRODUCTS.map((product) => (
              <a
                key={product.id}
                href={`#${product.id}`}
                className="whitespace-nowrap transition-colors hover:text-[#111111] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none"
              >
                {product.title}
              </a>
            ))}
            <span aria-hidden="true" className="hidden text-black/15 sm:inline">·</span>
            <button
              type="button"
              onClick={() => setLegalTab('privacidad')}
              className="whitespace-nowrap transition-colors hover:text-[#111111] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none"
            >
              Privacidad
            </button>
            <button
              type="button"
              onClick={() => setLegalTab('cookies')}
              className="whitespace-nowrap transition-colors hover:text-[#111111] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none"
            >
              Cookies
            </button>
            <button
              type="button"
              onClick={() => setLegalTab('condiciones')}
              className="whitespace-nowrap transition-colors hover:text-[#111111] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none"
            >
              Condiciones
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href={bagWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('click_whatsapp', { source: 'footer' })}
              className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium whitespace-nowrap text-[#111111] transition-opacity hover:opacity-75 focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:outline-none"
            >
              <span
                className="flex h-6 w-6 items-center justify-center rounded-full bg-[#15803D] text-white"
                aria-hidden="true"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" />
              </span>
              <span className="tabular-nums">{WHATSAPP_DISPLAY}</span>
            </a>

            <a
              href="#inicio"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium whitespace-nowrap text-[#111111] transition-opacity hover:opacity-70 focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:outline-none"
            >
              <span>Subir</span>
              <ArrowUp className="h-3.5 w-3.5 stroke-[1.8]" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (56px height, total sticky chrome = 108px <= 15%) */}
      <nav
        aria-label="Navegación móvil"
        className="pb-safe fixed right-0 bottom-0 left-0 z-40 border-t border-black/[0.08] bg-white/92 backdrop-blur-md md:hidden"
      >
        <div className="grid h-14 grid-cols-5 items-center">
          <a
            href="#inicio"
            className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
              activeNav === 'inicio' ? 'text-[#111111]' : 'text-[#6E6E73]'
            }`}
          >
            <Home
              className={`h-[18px] w-[18px] ${
                activeNav === 'inicio' ? 'stroke-[2.2]' : 'stroke-[1.6]'
              }`}
              aria-hidden="true"
            />
            <span className="text-[10px] font-medium whitespace-nowrap leading-none">
              Inicio
            </span>
          </a>

          <a
            href="#airpods-pro-3"
            className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
              activeNav === 'airpods-pro-3' ? 'text-[#111111]' : 'text-[#6E6E73]'
            }`}
          >
            <Headphones
              className={`h-[18px] w-[18px] ${
                activeNav === 'airpods-pro-3' ? 'stroke-[2.2]' : 'stroke-[1.6]'
              }`}
              aria-hidden="true"
            />
            <span className="text-[10px] font-medium whitespace-nowrap leading-none">
              AirPods
            </span>
          </a>

          <a
            href="#wallet-magsafe"
            className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
              activeNav === 'wallet-magsafe' ? 'text-[#111111]' : 'text-[#6E6E73]'
            }`}
          >
            <Wallet
              className={`h-[18px] w-[18px] ${
                activeNav === 'wallet-magsafe' ? 'stroke-[2.2]' : 'stroke-[1.6]'
              }`}
              aria-hidden="true"
            />
            <span className="text-[10px] font-medium whitespace-nowrap leading-none">
              Wallet
            </span>
          </a>

          <a
            href="#cables-c-lightning"
            className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
              activeNav === 'cables-c-lightning' || activeNav === 'cable-mallado-60w'
                ? 'text-[#111111]'
                : 'text-[#6E6E73]'
            }`}
          >
            <Cable
              className={`h-[18px] w-[18px] ${
                activeNav === 'cables-c-lightning' || activeNav === 'cable-mallado-60w'
                  ? 'stroke-[2.2]'
                  : 'stroke-[1.6]'
              }`}
              aria-hidden="true"
            />
            <span className="text-[10px] font-medium whitespace-nowrap leading-none">
              Cables
            </span>
          </a>

          <a
            href="#adaptador-20w"
            className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
              activeNav === 'adaptador-20w' ? 'text-[#111111]' : 'text-[#6E6E73]'
            }`}
          >
            <Plug
              className={`h-[18px] w-[18px] ${
                activeNav === 'adaptador-20w' ? 'stroke-[2.2]' : 'stroke-[1.6]'
              }`}
              aria-hidden="true"
            />
            <span className="text-[10px] font-medium whitespace-nowrap leading-none">
              20W
            </span>
          </a>
        </div>
      </nav>

      {/* Product Detail Modal (PC) / Bottom Sheet (Mobile) */}
      <ProductDetailSheet
        product={detailProduct}
        initialOptionId={detailProduct ? selectedOptions[detailProduct.id] : undefined}
        whatsappUrl={bagWhatsAppUrl}
        onClose={() => setDetailProduct(null)}
        onAddToBag={handleAddToBag}
      />

      {/* Slide-over Bag Drawer */}
      <BagDrawer
        isOpen={isBagOpen}
        items={bagItems}
        onClose={() => setIsBagOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearBag={handleClearBag}
      />

      {/* Persistent Bottom Live Bag Tracker (visible while scrolling on PC & Phone) */}
      {!isBagOpen && !detailProduct && (
        <div
          aria-label="Seguimiento de bolsa"
          className="fixed right-3 bottom-[64px] left-3 z-30 md:right-auto md:bottom-5 md:left-1/2 md:w-full md:max-w-lg md:-translate-x-1/2 md:px-0"
        >
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#111111]/95 px-3 py-2 text-white shadow-xl backdrop-blur-md sm:gap-3 sm:px-4 sm:py-2.5">
            <button
              type="button"
              onClick={() => setIsBagOpen(true)}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
            >
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/12 text-white">
                <ShoppingBag className="h-4 w-4 stroke-[1.9]" aria-hidden="true" />
                {totalBagCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-white px-1 text-[10px] font-semibold text-[#111111] tabular-nums">
                    {totalBagCount}
                  </span>
                )}
              </span>

              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold whitespace-nowrap">
                    Bolsa
                  </span>
                  <span className="text-xs font-semibold text-white/95 tabular-nums">
                    {formatPrice(totalBagAmount)}
                  </span>
                </span>
                <span className="block truncate text-[11px] text-white/70">
                  {bagPreviewText}
                </span>
              </span>
            </button>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  trackEvent('open_bag', {
                    source: 'bottom_tracker',
                    itemCount: totalBagCount,
                    totalAmount: totalBagAmount,
                  });
                  setIsBagOpen(true);
                }}
                className="inline-flex min-h-[40px] items-center rounded-xl bg-white px-3 text-xs font-medium whitespace-nowrap text-[#111111] transition-colors hover:bg-white/90 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              >
                Ver
              </button>

              <a
                href={`tel:+${WHATSAPP_NUMBER}`}
                onClick={() => trackEvent('click_call', { source: 'bottom_tracker' })}
                aria-label={`Llamar al ${WHATSAPP_DISPLAY}`}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/14 text-white transition-colors hover:bg-white/24 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              >
                <Phone className="h-4 w-4 stroke-[1.9]" aria-hidden="true" />
              </a>

              <a
                href={bagWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent('click_whatsapp', {
                    source: 'bottom_tracker',
                    itemCount: totalBagCount,
                    totalAmount: totalBagAmount,
                  })
                }
                aria-label="Pedir por WhatsApp"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#15803D] text-white transition-colors hover:bg-[#166534] focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:outline-none"
              >
                <WhatsAppIcon className="h-4.5 w-4.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Floating WhatsApp button with clean clearance */}
      <a
        href={bagWhatsAppUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() =>
          trackEvent('click_whatsapp', {
            source: 'floating_button',
            itemCount: totalBagCount,
            totalAmount: totalBagAmount,
          })
        }
        aria-label={`Escribir por WhatsApp al ${WHATSAPP_DISPLAY}`}
        className="fixed right-6 bottom-5 z-30 hidden h-13 w-13 items-center justify-center rounded-full bg-[#15803D] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#166534] active:scale-95 focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 focus-visible:outline-none md:flex"
      >
        <WhatsAppIcon className="h-6 w-6" />
      </a>

      {/* Legal & Privacy Modal */}
      <LegalModal
        activeTab={legalTab}
        onChangeTab={setLegalTab}
        onClose={() => setLegalTab(null)}
        bagItems={bagItems}
      />

      {/* Subtle Toast Confirmation */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast fixed bottom-[126px] left-1/2 z-50 rounded-full bg-[#111111] px-4 py-2.5 text-xs font-medium whitespace-nowrap text-white shadow-lg md:bottom-24"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
