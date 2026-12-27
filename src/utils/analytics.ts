export type CatalogEventName =
  | 'view_product'
  | 'add_to_bag'
  | 'remove_from_bag'
  | 'open_bag'
  | 'click_whatsapp'
  | 'click_call'
  | 'copy_summary'
  | 'filter_category'
  | 'swap_image';

export interface CatalogEventPayload {
  productId?: string;
  productTitle?: string;
  option?: string;
  price?: number;
  totalAmount?: number;
  itemCount?: number;
  source?: string;
}

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export function trackEvent(
  eventName: CatalogEventName,
  payload: CatalogEventPayload = {}
): void {
  if (typeof window === 'undefined') return;
  try {
    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({
        event: eventName,
        ...payload,
      });
    }
  } catch {
    // Analytics must never interrupt user actions
  }
}
