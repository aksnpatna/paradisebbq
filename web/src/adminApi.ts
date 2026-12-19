import type { BuffetPackage, MenuCategoryKey, OfferItem, RestaurantInfo } from './types';

export interface AdminMenuItem {
  id: string;
  name: string;
  description: string;
  category: MenuCategoryKey;
  isVeg: boolean;
  priceInr: number;
  includedInBuffet: boolean;
  badge?: string;
  imageKey?: string;
  active: boolean;
}

export interface AdminOfferItem extends OfferItem {
  active: boolean;
}

export interface AdminCmsPayload {
  restaurant: Partial<RestaurantInfo>;
  buffetPackages: BuffetPackage[];
  signatureDishes: AdminMenuItem[];
  fullMenu: AdminMenuItem[];
  offers: AdminOfferItem[];
}

export interface AdminApiResult {
  ok: boolean;
  code?: string;
  error?: string;
  token?: string;
  expiresInSec?: number;
  adminData?: AdminCmsPayload;
  publicData?: Record<string, unknown>;
  updatedAt?: string;
}

const SESSION_TOKEN_KEY = 'paradise_admin_session_token_v1';
const CUSTOM_SCRIPT_URL_KEY = 'paradise_admin_script_url_v1';
const LIVE_CACHE_KEY = 'paradise_bbq_live_entity_v1';

export function isValidAppsScriptUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'script.google.com' &&
      parsed.pathname.startsWith('/macros/s/')
    );
  } catch {
    return false;
  }
}

export function getConfiguredApiUrl(): string {
  const envUrl = (import.meta.env.VITE_DATA_URL || '').trim();
  if (envUrl) return envUrl;
  try {
    const stored = localStorage.getItem(CUSTOM_SCRIPT_URL_KEY) || '';
    if (isValidAppsScriptUrl(stored)) return stored.trim();
  } catch {
    // Ignore storage errors
  }
  return '';
}

export function hasBuiltInApiUrl(): boolean {
  return Boolean((import.meta.env.VITE_DATA_URL || '').trim());
}

export function saveCustomApiUrl(url: string): void {
  try {
    if (url.trim()) {
      localStorage.setItem(CUSTOM_SCRIPT_URL_KEY, url.trim());
    } else {
      localStorage.removeItem(CUSTOM_SCRIPT_URL_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadStoredSessionToken(): string {
  try {
    return sessionStorage.getItem(SESSION_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function saveSessionToken(token: string): void {
  try {
    if (token) {
      sessionStorage.setItem(SESSION_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function syncPublicLiveCache(publicData?: Record<string, unknown>): void {
  if (!publicData) return;
  try {
    localStorage.setItem(LIVE_CACHE_KEY, JSON.stringify(publicData));
  } catch {
    // Ignore storage quota errors
  }
}

async function postToAppsScript(
  endpoint: string,
  body: Record<string, unknown>
): Promise<AdminApiResult> {
  if (!endpoint) {
    return {
      ok: false,
      code: 'NO_ENDPOINT',
      error: 'Google Apps Script URL is not configured yet.'
    };
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 20000);

  try {
    // text/plain avoids CORS preflight OPTIONS requests, which Google Apps Script rejects.
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });

    const text = await response.text();
    let json: AdminApiResult;
    try {
      json = JSON.parse(text) as AdminApiResult;
    } catch {
      return {
        ok: false,
        error:
          'Unexpected response from Google Apps Script. Make sure the Web App is deployed with "Execute as: Me" and "Who has access: Anyone".'
      };
    }

    return json;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        error: 'Request timed out. Please check your internet connection and try again.'
      };
    }
    return {
      ok: false,
      error:
        'Could not reach the Google Apps Script server. Verify the deployment URL and network connection.'
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function adminLogin(endpoint: string, pin: string): Promise<AdminApiResult> {
  return postToAppsScript(endpoint, { action: 'login', pin });
}

export function adminFetchData(endpoint: string, token: string): Promise<AdminApiResult> {
  return postToAppsScript(endpoint, { action: 'getAdminData', token });
}

export function adminSaveAll(
  endpoint: string,
  token: string,
  data: AdminCmsPayload
): Promise<AdminApiResult> {
  return postToAppsScript(endpoint, { action: 'saveAll', token, data });
}

export function adminLogout(endpoint: string, token: string): Promise<AdminApiResult> {
  return postToAppsScript(endpoint, { action: 'logout', token });
}
