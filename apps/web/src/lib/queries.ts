import { useQuery } from '@tanstack/react-query';
import { api } from './api';

export const useCatalogue = () =>
  useQuery({ queryKey: ['catalogue'], queryFn: api.catalogue, staleTime: 5 * 60_000 });

export const useSite = () =>
  useQuery({ queryKey: ['site'], queryFn: api.site, staleTime: 30 * 60_000 });

export const useReviews = () =>
  useQuery({ queryKey: ['reviews'], queryFn: api.reviews, staleTime: 60_000 });
