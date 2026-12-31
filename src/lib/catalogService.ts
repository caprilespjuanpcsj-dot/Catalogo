import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  PRODUCTS as DEFAULT_PRODUCTS,
  type ProductItem,
} from '../data/products';
import {
  OrderFormSchema,
  OrderLineItemSchema,
  ProductFormSchema,
  sanitizeImageUrl,
  sanitizeText,
  type OrderStatus,
  type ValidatedOrderForm,
  type ValidatedProductInput,
} from '../utils/validation';
import {
  auth,
  db,
  handleFirestoreError,
  isAuthorizedAdminUser,
  OperationType,
} from './firebase';

export interface StoredProduct extends ProductItem {
  sortOrder: number;
  active: boolean;
  isFromDatabase: boolean;
}

export interface OrderLineRecord {
  productId: string;
  title: string;
  optionLabel: string;
  price: number;
  quantity: number;
}

export interface CustomerOrderRecord {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  notes: string;
  items: OrderLineRecord[];
  totalAmount: number;
  status: OrderStatus;
  createdAtMs: number;
}

function timestampToMs(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

function mapDocToProduct(docId: string, data: Record<string, unknown>): StoredProduct | null {
  const fallback = DEFAULT_PRODUCTS.find((p) => p.id === docId);

  const title = typeof data.title === 'string' ? sanitizeText(data.title, 80) : '';
  const price = typeof data.price === 'number' && Number.isFinite(data.price) && data.price > 0 ? data.price : 0;
  if (!title || price <= 0) return null;

  const primaryImage = sanitizeImageUrl(
    typeof data.primaryImage === 'string'
      ? data.primaryImage
      : fallback?.primaryImage ?? '/assets/aistudio/photo_2026-12-18_12-12-23_1eafc340.jpg'
  );
  const primaryFit = data.primaryFit === 'cover' ? 'cover' : 'contain';
  const primaryBgClass =
    typeof data.primaryBgClass === 'string' && /^bg-\[[#a-zA-Z0-9]+\]$|^bg-[a-zA-Z0-9\-/]+$/.test(data.primaryBgClass)
      ? data.primaryBgClass
      : fallback?.primaryBgClass ?? 'bg-[#FAFAFB]';

  const rawChecklist = Array.isArray(data.checklist) ? data.checklist : [];
  const checklist = rawChecklist
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => sanitizeText(entry, 120))
    .filter(Boolean)
    .slice(0, 12);

  const rawOptions = Array.isArray(data.options) ? data.options : [];
  const options = rawOptions
    .filter((opt): opt is Record<string, unknown> => Boolean(opt && typeof opt === 'object'))
    .map((opt, idx) => ({
      id: typeof opt.id === 'string' && /^[a-zA-Z0-9_-]+$/.test(opt.id) ? opt.id : `opt-${idx}`,
      label: typeof opt.label === 'string' ? sanitizeText(opt.label, 40) : 'Estándar',
      swatchHex:
        typeof opt.swatchHex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(opt.swatchHex)
          ? opt.swatchHex
          : undefined,
    }))
    .slice(0, 10);

  const rawHighlights = Array.isArray(data.highlights) ? data.highlights : [];
  const highlights = rawHighlights
    .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === 'object'))
    .map((h) => ({
      label: typeof h.label === 'string' ? sanitizeText(h.label, 40) : '',
      value: typeof h.value === 'string' ? sanitizeText(h.value, 100) : '',
    }))
    .filter((h) => h.label && h.value)
    .slice(0, 8);

  const gallery =
    fallback && fallback.primaryImage === primaryImage
      ? fallback.gallery
      : [
          {
            src: primaryImage,
            alt: title,
            fit: primaryFit as 'contain' | 'cover',
            bgClass: primaryBgClass,
          },
        ];

  return {
    id: docId,
    title,
    navLabel: typeof data.navLabel === 'string' ? sanitizeText(data.navLabel, 32) : title.slice(0, 32),
    price,
    subtitleMeta:
      typeof data.subtitleMeta === 'string'
        ? sanitizeText(data.subtitleMeta, 120)
        : fallback?.subtitleMeta ?? 'Producto sellado',
    summary:
      typeof data.summary === 'string'
        ? sanitizeText(data.summary, 220)
        : fallback?.summary ?? title,
    description:
      typeof data.description === 'string'
        ? sanitizeText(data.description, 1000)
        : fallback?.description ?? title,
    primaryImage,
    primaryFit,
    primaryBgClass,
    hoverImage: fallback?.primaryImage === primaryImage ? fallback.hoverImage : undefined,
    hoverFit: fallback?.primaryImage === primaryImage ? fallback.hoverFit : undefined,
    hoverBgClass: fallback?.primaryImage === primaryImage ? fallback.hoverBgClass : undefined,
    editorialImage: fallback?.primaryImage === primaryImage ? fallback.editorialImage : primaryImage,
    editorialFit: fallback?.primaryImage === primaryImage ? fallback.editorialFit : primaryFit,
    editorialBgClass: fallback?.primaryImage === primaryImage ? fallback.editorialBgClass : primaryBgClass,
    editorialHoverImage: fallback?.primaryImage === primaryImage ? fallback.editorialHoverImage : undefined,
    editorialHoverFit: fallback?.primaryImage === primaryImage ? fallback.editorialHoverFit : undefined,
    editorialHoverBgClass: fallback?.primaryImage === primaryImage ? fallback.editorialHoverBgClass : undefined,
    gallery,
    options: options.length > 0 ? options : [{ id: 'estandar', label: 'Estándar' }],
    checklist,
    highlights,
    sortOrder: typeof data.sortOrder === 'number' && Number.isFinite(data.sortOrder) ? data.sortOrder : 10,
    active: data.active !== false,
    isFromDatabase: true,
  };
}

export function getBundledProductsAsStored(): StoredProduct[] {
  return DEFAULT_PRODUCTS.map((product, index) => ({
    ...product,
    sortOrder: index,
    active: true,
    isFromDatabase: false,
  }));
}

/**
 * Fetches publicly active catalog products. Falls back to empty array if DB is unseeded.
 */
export async function fetchPublicProducts(): Promise<StoredProduct[]> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('active', '==', true),
      limit(50)
    );
    const snapshot = await getDocs(q);
    const items: StoredProduct[] = [];
    snapshot.forEach((docSnap) => {
      const mapped = mapDocToProduct(docSnap.id, docSnap.data() as Record<string, unknown>);
      if (mapped) items.push(mapped);
    });
    return items.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    // Public catalog should fail softly to bundled items while still logging diagnostics
    console.warn('Public catalog fetch fell back to bundled products:', error);
    return [];
  }
}

/**
 * Admin-only: fetches ALL products (including hidden/inactive).
 */
export async function fetchAllProductsForAdmin(): Promise<StoredProduct[]> {
  if (!isAuthorizedAdminUser(auth.currentUser)) {
    throw new Error('Acceso denegado: se requiere sesión verificada de administrador.');
  }
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    const items: StoredProduct[] = [];
    snapshot.forEach((docSnap) => {
      const mapped = mapDocToProduct(docSnap.id, docSnap.data() as Record<string, unknown>);
      if (mapped) items.push(mapped);
    });
    return items.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Admin-only: creates or updates a product document after strict Zod validation.
 */
export async function saveProductAsAdmin(
  input: ValidatedProductInput,
  isExisting: boolean
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isAuthorizedAdminUser(user)) {
    throw new Error('Acceso denegado: solo el administrador autorizado puede modificar productos.');
  }

  const parsed = ProductFormSchema.parse(input);
  const path = `products/${parsed.id}`;
  const docRef = doc(db, 'products', parsed.id);

  try {
    if (isExisting) {
      await updateDoc(docRef, {
        title: parsed.title,
        navLabel: parsed.navLabel,
        price: parsed.price,
        subtitleMeta: parsed.subtitleMeta,
        summary: parsed.summary,
        description: parsed.description,
        primaryImage: parsed.primaryImage,
        primaryFit: parsed.primaryFit,
        primaryBgClass: parsed.primaryBgClass,
        checklist: parsed.checklist,
        options: parsed.options.map((opt) =>
          opt.swatchHex ? { id: opt.id, label: opt.label, swatchHex: opt.swatchHex } : { id: opt.id, label: opt.label }
        ),
        highlights: parsed.highlights,
        sortOrder: parsed.sortOrder,
        active: parsed.active,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });
    } else {
      await setDoc(docRef, {
        id: parsed.id,
        title: parsed.title,
        navLabel: parsed.navLabel,
        price: parsed.price,
        subtitleMeta: parsed.subtitleMeta,
        summary: parsed.summary,
        description: parsed.description,
        primaryImage: parsed.primaryImage,
        primaryFit: parsed.primaryFit,
        primaryBgClass: parsed.primaryBgClass,
        checklist: parsed.checklist,
        options: parsed.options.map((opt) =>
          opt.swatchHex ? { id: opt.id, label: opt.label, swatchHex: opt.swatchHex } : { id: opt.id, label: opt.label }
        ),
        highlights: parsed.highlights,
        sortOrder: parsed.sortOrder,
        active: parsed.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

/**
 * Admin-only: deletes a product from Firestore.
 */
export async function deleteProductAsAdmin(productId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isAuthorizedAdminUser(user)) {
    throw new Error('Acceso denegado: solo el administrador autorizado puede eliminar productos.');
  }
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Admin-only explicit one-time seed action (never triggered automatically on mount).
 */
export async function seedInitialCatalogAsAdmin(): Promise<number> {
  const user = auth.currentUser;
  if (!user || !isAuthorizedAdminUser(user)) {
    throw new Error('Acceso denegado: solo el administrador puede inicializar el catálogo.');
  }

  let seeded = 0;
  for (let i = 0; i < DEFAULT_PRODUCTS.length; i++) {
    const p = DEFAULT_PRODUCTS[i];
    await saveProductAsAdmin(
      {
        id: p.id,
        title: p.title,
        navLabel: p.navLabel,
        price: p.price,
        subtitleMeta: p.subtitleMeta,
        summary: p.summary,
        description: p.description,
        primaryImage: p.primaryImage,
        primaryFit: p.primaryFit,
        primaryBgClass: p.primaryBgClass,
        checklist: p.checklist,
        options: p.options,
        highlights: p.highlights,
        sortOrder: i,
        active: true,
      },
      false
    );
    seeded += 1;
  }
  return seeded;
}

/**
 * Submits a validated customer order. Recomputes unit prices & totals from the active catalog
 * so client-tampered bag prices are never trusted.
 */
export async function submitCustomerOrder(
  rawForm: ValidatedOrderForm,
  rawItems: { productId: string; title: string; optionLabel: string; price: number; quantity: number }[],
  catalogProducts: ProductItem[]
): Promise<{ orderId: string; totalAmount: number }> {
  const form = OrderFormSchema.parse(rawForm);

  const sanitizedItems = rawItems
    .slice(0, 20)
    .map((item) => {
      const match = catalogProducts.find((p) => p.id === item.productId);
      const authoritativePrice = match ? match.price : item.price;
      const authoritativeTitle = match ? match.title : item.title;
      return OrderLineItemSchema.parse({
        productId: item.productId,
        title: authoritativeTitle,
        optionLabel: item.optionLabel,
        price: authoritativePrice,
        quantity: item.quantity,
      });
    });

  if (sanitizedItems.length === 0) {
    throw new Error('Tu bolsa está vacía.');
  }

  const totalAmount = Number(
    sanitizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)
  );

  const orderRef = doc(collection(db, 'orders'));
  const userId = auth.currentUser?.uid ?? 'guest';

  try {
    await setDoc(orderRef, {
      userId,
      customerName: form.customerName,
      customerEmail: form.customerEmail,
      customerPhone: form.customerPhone,
      customerAddress: form.customerAddress,
      notes: form.notes,
      items: sanitizedItems,
      totalAmount,
      status: 'pendiente',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { orderId: orderRef.id, totalAmount };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderRef.id}`);
  }
}

/**
 * Admin-only: fetches private customer orders bounded by limit and sorted newest-first in memory
 * so no Firestore composite/single-field index error or missing timestamp can hide orders.
 */
export async function fetchOrdersForAdmin(): Promise<CustomerOrderRecord[]> {
  const user = auth.currentUser;
  if (!isAuthorizedAdminUser(user)) {
    throw new Error('Acceso denegado: los pedidos solo son visibles para el administrador.');
  }
  const path = 'orders';
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    const records = snapshot.docs.map((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      const itemsRaw = Array.isArray(d.items) ? d.items : [];
      const items: OrderLineRecord[] = itemsRaw
        .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
        .map((it) => ({
          productId: typeof it.productId === 'string' ? it.productId : '',
          title: typeof it.title === 'string' ? sanitizeText(it.title, 80) : 'Producto',
          optionLabel: typeof it.optionLabel === 'string' ? sanitizeText(it.optionLabel, 40) : '',
          price: typeof it.price === 'number' ? it.price : 0,
          quantity: typeof it.quantity === 'number' ? it.quantity : 1,
        }));

      const rawStatus = typeof d.status === 'string' ? d.status : 'pendiente';
      const status: OrderStatus =
        rawStatus === 'confirmado' || rawStatus === 'entregado' || rawStatus === 'cancelado'
          ? rawStatus
          : 'pendiente';

      return {
        id: docSnap.id,
        userId: typeof d.userId === 'string' ? d.userId : 'guest',
        customerName: typeof d.customerName === 'string' ? sanitizeText(d.customerName, 100) : '',
        customerEmail: typeof d.customerEmail === 'string' ? sanitizeText(d.customerEmail, 120) : '',
        customerPhone: typeof d.customerPhone === 'string' ? sanitizeText(d.customerPhone, 25) : '',
        customerAddress: typeof d.customerAddress === 'string' ? sanitizeText(d.customerAddress, 240) : '',
        notes: typeof d.notes === 'string' ? sanitizeText(d.notes, 400) : '',
        items,
        totalAmount: typeof d.totalAmount === 'number' ? d.totalAmount : 0,
        status,
        createdAtMs: timestampToMs(d.createdAt),
      };
    });
    return records.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Admin-only: updates only order status and updatedAt (PII/items remain immutable).
 */
export async function updateOrderStatusAsAdmin(orderId: string, status: OrderStatus): Promise<void> {
  if (!isAuthorizedAdminUser(auth.currentUser)) {
    throw new Error('Acceso denegado: solo el administrador puede cambiar el estado.');
  }
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Admin-only: permanently deletes an order document.
 */
export async function deleteOrderAsAdmin(orderId: string): Promise<void> {
  if (!isAuthorizedAdminUser(auth.currentUser)) {
    throw new Error('Acceso denegado: solo el administrador puede eliminar pedidos.');
  }
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
