import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const defaultApiUrl = 'https://talentmanch.onrender.com/api';
const apiUrl = (process.env.EXPO_PUBLIC_API_URL || defaultApiUrl).replace(/\/$/, '');
const tokenKey = 'gurusaathi-auth-token';
const cachedUserKey = 'gurusaathi-cached-user';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function saveToken(token) {
  if (typeof token !== 'string' || !token.trim()) {
    throw new Error('The server did not return a valid sign-in session.');
  }

  if (Platform.OS === 'web') globalThis.localStorage?.setItem(tokenKey, token);
  else await SecureStore.setItemAsync(tokenKey, token);

  if (await readToken() !== token) {
    throw new Error('The sign-in session could not be verified in device storage. Please try again.');
  }
}

export async function readToken() {
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(tokenKey) || null;
  return SecureStore.getItemAsync(tokenKey);
}

export async function clearToken() {
  if (Platform.OS === 'web') globalThis.localStorage?.removeItem(tokenKey);
  else await SecureStore.deleteItemAsync(tokenKey);
}

export async function saveCachedUser(user) {
  const cachedUser = {
    ...user,
    photo: typeof user.photo === 'string' && user.photo.startsWith('data:') ? null : user.photo,
  };
  const value = JSON.stringify(cachedUser);
  if (Platform.OS === 'web') globalThis.localStorage?.setItem(cachedUserKey, value);
  else await SecureStore.setItemAsync(cachedUserKey, value);
}

export async function readCachedUser() {
  const value = Platform.OS === 'web'
    ? globalThis.localStorage?.getItem(cachedUserKey)
    : await SecureStore.getItemAsync(cachedUserKey);
  return value ? JSON.parse(value) : null;
}

export async function clearCachedUser() {
  if (Platform.OS === 'web') globalThis.localStorage?.removeItem(cachedUserKey);
  else await SecureStore.deleteItemAsync(cachedUserKey);
}

export async function apiRequest(path, options = {}) {
  const token = await readToken();
  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = { ...(isForm ? {} : { 'Content-Type': 'application/json' }), ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${apiUrl}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.message || 'The request could not be completed.', response.status);
  return data;
}

async function uploadFile(path, field, asset, mimeType) {
  const form = new FormData();
  if (Platform.OS === 'web' && asset.file) form.append(field, asset.file, asset.name);
  else form.append(field, { uri: asset.uri, name: asset.name, type: mimeType });
  return apiRequest(path, { method: 'PUT', body: form });
}

export function uploadPhoto(asset) {
  const extension = asset.uri?.split('.').pop()?.toLowerCase();
  const mimeType = asset.mimeType || (extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg');
  return uploadFile('/me/photo', 'photo', asset, mimeType);
}

export function mapApiUser(user) {
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    email: user.email,
    qualification: user.qualification,
    role: user.role,
    photo: user.photoUrl || null,
    resume: user.resumeName || user.resumeUrl || '',
    resumeUrl: user.resumeUrl || '',
    subject: user.subject || '',
    topics: user.topics || [],
    availability: user.availability?.days?.length ? `${user.availability.days.join(', ')} · ${user.availability.from}–${user.availability.to}` : '',
    days: user.availability?.days || [],
    availableFrom: user.availability?.from || '',
    availableTo: user.availability?.to || '',
    minAmount: user.minAmount,
    maxAmount: user.maxAmount,
    budget: user.minAmount != null ? `₹${user.minAmount}–${user.maxAmount} / hr` : '',
    rate: user.minAmount != null ? `₹${user.minAmount}–${user.maxAmount} / hr` : '',
  };
}

export function mapApiPerson(person) {
  return {
    ...person,
    id: person.id || person._id,
    initials: person.name?.slice(0, 2).toUpperCase(),
    rate: person.minAmount != null ? `₹${person.minAmount}–${person.maxAmount} / hr` : 'Fee not set',
    budget: person.minAmount != null ? `₹${person.minAmount}–${person.maxAmount} / hr` : 'Budget not set',
  };
}