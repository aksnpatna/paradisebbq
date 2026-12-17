import rawEntity from '../../shared/restaurant_data.json';
import type { RestaurantEntity } from './types';

export const bundledRestaurantEntity = rawEntity as RestaurantEntity;
export const restaurantEntity = bundledRestaurantEntity;

const LIVE_CACHE_KEY = 'paradise_bbq_live_entity_v1';

function isNonEmptyArray<T>(value: unknown): value is T[] {
  return Array.isArray(value) && value.length > 0;
}

function mergeWithBundled(candidate: unknown): RestaurantEntity | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const raw = candidate as Partial<RestaurantEntity>;
  if (!raw.restaurant || typeof raw.restaurant !== 'object') return null;

  return {
    restaurant: {
      ...bundledRestaurantEntity.restaurant,
      ...raw.restaurant
    },
    weeklyHours: isNonEmptyArray(raw.weeklyHours)
      ? raw.weeklyHours
      : bundledRestaurantEntity.weeklyHours,
    buffetPackages: isNonEmptyArray(raw.buffetPackages)
      ? raw.buffetPackages
      : bundledRestaurantEntity.buffetPackages,
    signatureDishes: isNonEmptyArray(raw.signatureDishes)
      ? raw.signatureDishes
      : bundledRestaurantEntity.signatureDishes,
    fullMenu: isNonEmptyArray(raw.fullMenu)
      ? raw.fullMenu
      : bundledRestaurantEntity.fullMenu,
    galleryPhotos: isNonEmptyArray(raw.galleryPhotos)
      ? raw.galleryPhotos
      : bundledRestaurantEntity.galleryPhotos,
    reviewHighlights: isNonEmptyArray(raw.reviewHighlights)
      ? raw.reviewHighlights
      : bundledRestaurantEntity.reviewHighlights,
    offers: isNonEmptyArray(raw.offers)
      ? raw.offers
      : bundledRestaurantEntity.offers,
    bookingOptions:
      raw.bookingOptions && typeof raw.bookingOptions === 'object'
        ? {
            ...bundledRestaurantEntity.bookingOptions,
            ...raw.bookingOptions
          }
        : bundledRestaurantEntity.bookingOptions
  };
}

export function loadInitialRestaurantEntity(): RestaurantEntity {
  try {
    const cached = localStorage.getItem(LIVE_CACHE_KEY);
    if (cached) {
      const merged = mergeWithBundled(JSON.parse(cached));
      if (merged) return merged;
    }
  } catch {
    // Ignore corrupt or blocked localStorage and fall back to bundled entity.
  }
  return bundledRestaurantEntity;
}

export async function fetchLiveRestaurantEntity(): Promise<RestaurantEntity | null> {
  const configuredUrl = import.meta.env.VITE_DATA_URL?.trim();
  const endpoint = configuredUrl || '/restaurant_data.json';

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(endpoint, {
      cache: 'no-store',
      signal: controller.signal
    });
    if (!response.ok) return null;

    const json: unknown = await response.json();
    const merged = mergeWithBundled(json);
    if (!merged) return null;

    try {
      localStorage.setItem(LIVE_CACHE_KEY, JSON.stringify(merged));
    } catch {
      // Ignore storage quota errors.
    }
    return merged;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function imagePath(imageKey?: string): string {
  if (!imageKey) return '/images/hero_grill.jpg';
  if (/^https?:\/\//i.test(imageKey)) return imageKey;
  return `/images/${imageKey}.jpg`;
}

export function buildWhatsAppUrl(
  message: string,
  whatsappNumber: string = bundledRestaurantEntity.restaurant.whatsappNumber
): string {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function buildDirectionsUrl(
  mapQuery: string = bundledRestaurantEntity.restaurant.mapQuery
): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
}
