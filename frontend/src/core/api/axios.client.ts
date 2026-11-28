import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Platform } from 'react-native';

const SERVER_URL_KEY = '@app_comida:server_url';

function getDefaultServerUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const host = window.location.hostname || 'localhost';
    return `http://${host}:3000`;
  }
  return 'http://192.168.1.100:3000';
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
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    const normalized = envUrl.replace(/\/+$/, '');
    currentBaseUrl = normalized;
    apiClient.defaults.baseURL = normalized;
    return currentBaseUrl;
  }

  try {
    const saved = await AsyncStorage.getItem(SERVER_URL_KEY);
    if (saved) {
      currentBaseUrl = saved;
      apiClient.defaults.baseURL = saved;
    }
  } catch {
    // Fallback to default URL
  }
  return currentBaseUrl;
}

export async function setServerUrl(url: string): Promise<string> {
  const normalized = url.trim().replace(/\/+$/, '');
  currentBaseUrl = normalized;
  apiClient.defaults.baseURL = normalized;
  await AsyncStorage.setItem(SERVER_URL_KEY, normalized);
  return normalized;
}

export function getServerUrl(): string {
  return currentBaseUrl;
}
