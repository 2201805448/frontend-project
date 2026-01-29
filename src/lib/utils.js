import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Prepend the backend storage URL to relative image paths
 * Handles both absolute URLs and relative paths
 */
export function getImageUrl(path) {
  if (!path) return '';
  if (path.startsWith('http')) return path;

  // Base URL for Laravel storage
  const baseUrl = 'http://127.0.0.1:8000';

  // Ensure we don't have double slashes
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  // Laravel usually stores in 'storage/' public disk
  if (cleanPath.startsWith('/storage/')) {
    return `${baseUrl}${cleanPath}`;
  }

  return `${baseUrl}/storage${cleanPath}`;
}
