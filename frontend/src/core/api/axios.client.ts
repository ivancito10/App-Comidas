import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const SERVER_URL_KEY = '@app_comida:server_url';
const PRODUCTION_FALLBACK_URL = 'https://app-comidas-api.onrender.com';

function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function getDefaultServerUrl(): string {
  const raw = process.env.EXPO_PUBLIC_API_URL || PRODUCTION_FALLBACK_URL;
  return normalizeUrl(raw);
}

const DEFAULT_SERVER_URL = getDefaultServerUrl();

let currentBaseUrl = DEFAULT_SERVER_URL;

export const apiClient = axios.create({
  baseURL: currentBaseUrl,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function loadServerUrl(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(SERVER_URL_KEY);
    if (saved && saved.trim()) {
      const normalized = normalizeUrl(saved);
      currentBaseUrl = normalized;
      apiClient.defaults.baseURL = normalized;
      return currentBaseUrl;
    }
  } catch {
    // Fallback to default URL
  }

  currentBaseUrl = DEFAULT_SERVER_URL;
  apiClient.defaults.baseURL = DEFAULT_SERVER_URL;
  return currentBaseUrl;
}

export async function setServerUrl(url: string): Promise<string> {
  const normalized = normalizeUrl(url);
  currentBaseUrl = normalized;
  apiClient.defaults.baseURL = normalized;
  await AsyncStorage.setItem(SERVER_URL_KEY, normalized);
  return normalized;
}

export function getServerUrl(): string {
  return currentBaseUrl;
}
