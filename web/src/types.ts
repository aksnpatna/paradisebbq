export type MenuCategoryKey =
  | 'FROM_THE_GRILL'
  | 'STARTERS'
  | 'MAINS_AND_BIRYANI'
  | 'CHINESE'
  | 'BREADS_AND_RICE'
  | 'DESSERTS_AND_DRINKS';

export const MENU_CATEGORY_LABELS: Record<MenuCategoryKey, string> = {
  FROM_THE_GRILL: 'From the Grill',
  STARTERS: 'Starters',
  MAINS_AND_BIRYANI: 'Mains & Biryani',
  CHINESE: 'Chinese',
  BREADS_AND_RICE: 'Breads & Rice',
  DESSERTS_AND_DRINKS: 'Desserts & Drinks'
};

export interface RestaurantInfo {
  name: string;
  shortBrandLeft: string;
  shortBrandRight: string;
  tagline: string;
  phoneDisplay: string;
  phoneRaw: string;
  whatsappNumber: string;
  websiteUrl: string;
  googleMapsUrl?: string;
  googleCid?: string;
  googleReserveUrl: string;
  googleReviewsUrl: string;
  instagramUrl?: string;
  facebookUrl?: string;
  zomatoUrl?: string;
  eazyDinerUrl?: string;
  address: string;
  shortAddress: string;
  mapQuery: string;
  rating: string;
  reviewCount: string;
  costForTwo: string;
  serviceOptions: string;
  dailyHours: string;
}

export interface DayHours {
  dayOfWeek: number;
  dayName: string;
  hours: string;
}

export interface BuffetPackage {
  id: string;
  tag: string;
  title: string;
  priceRange: string;
  isVeg: boolean;
  highlights: string[];
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: MenuCategoryKey;
  isVeg: boolean;
  priceInr: number;
  includedInBuffet: boolean;
  badge?: string;
  imageKey?: string;
}

export interface GalleryPhoto {
  id: string;
  caption: string;
  subtitle: string;
  imageKey: string;
}

export interface ReviewHighlight {
  title: string;
  body: string;
}

export interface OfferItem {
  id: string;
  badge: string;
  title: string;
  description: string;
  validity: string;
}

export interface SavedBooking {
  id: string;
  guestName: string;
  mobile: string;
  date: string;
  time: string;
  guests: string;
  occasion: string;
  buffetPreference: string;
  notes: string;
}

export interface RestaurantEntity {
  restaurant: RestaurantInfo;
  weeklyHours: DayHours[];
  buffetPackages: BuffetPackage[];
  signatureDishes: MenuItem[];
  fullMenu: MenuItem[];
  galleryPhotos: GalleryPhoto[];
  reviewHighlights: ReviewHighlight[];
  offers: OfferItem[];
  bookingOptions: {
    timeSlots: string[];
    guestOptions: string[];
    occasionOptions: string[];
    buffetPreferences: string[];
  };
}
