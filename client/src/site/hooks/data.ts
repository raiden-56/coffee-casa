import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { GalleryImage, MenuCategory, SiteData } from '@/lib/types';

export const useSite = () => useQuery({ queryKey: ['site'], queryFn: () => api<SiteData>('/site'), staleTime: 5 * 60_000 });
export const useMenu = () => useQuery({ queryKey: ['menu'], queryFn: () => api<MenuCategory[]>('/menu'), staleTime: 5 * 60_000 });
export const useGallery = () => useQuery({ queryKey: ['gallery'], queryFn: () => api<GalleryImage[]>('/gallery'), staleTime: 5 * 60_000 });
