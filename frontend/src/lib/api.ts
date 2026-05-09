/**
 * Cliente Axios pre-configurado.
 * Adjunta el JWT (si existe) y normaliza errores de la API.
 */
import axios, { AxiosError } from 'axios';
import type { ApiError } from '../types';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  timeout: 10_000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('canchaya:token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (resp) => resp,
  (error: AxiosError<ApiError>) => {
    // Si el token venció, limpiar estado para forzar login
    if (error.response?.status === 401) {
      localStorage.removeItem('canchaya:token');
    }
    return Promise.reject(error);
  }
);

/**
 * Convierte un AxiosError en un mensaje amigable para mostrar al usuario.
 */
export function getErrorMessage(err: unknown): string {
  if (axios.isAxiosError<ApiError>(err)) {
    const data = err.response?.data;
    if (data?.details) {
      const firstField = Object.values(data.details).flat().filter(Boolean)[0];
      if (firstField) return firstField as string;
    }
    return data?.message || 'Error de conexión con el servidor';
  }
  return 'Error inesperado';
}
