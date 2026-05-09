/**
 * Servicio de llamadas a la API de canchas, disponibilidad y reservas.
 */
import { api } from './api';
import type {
  Cancha,
  CanchaDisponibilidad,
  Deporte,
  Reserva,
  MetodoPago,
} from '../types';

export interface DisponibilidadResponse {
  fecha: string;
  deporte: Deporte | null;
  canchas: CanchaDisponibilidad[];
}

export const canchasApi = {
  list: async (filtros?: { deporte?: Deporte; estado?: 'HABILITADA' | 'DESHABILITADA' }) => {
    const { data } = await api.get<Cancha[]>('/canchas', { params: filtros });
    return data;
  },
  get: async (id: string) => {
    const { data } = await api.get<Cancha>(`/canchas/${id}`);
    return data;
  },
  create: async (input: {
    nombre: string;
    deporte: Deporte;
    capacidad: number;
    tarifaHora: number;
    descripcion?: string;
  }) => {
    const { data } = await api.post<Cancha>('/canchas', input);
    return data;
  },
  update: async (id: string, input: Partial<{
    nombre: string;
    capacidad: number;
    tarifaHora: number;
    descripcion: string;
  }>) => {
    const { data } = await api.patch<Cancha>(`/canchas/${id}`, input);
    return data;
  },
  deshabilitar: async (id: string) => {
    const { data } = await api.post<Cancha>(`/canchas/${id}/deshabilitar`);
    return data;
  },
  habilitar: async (id: string) => {
    const { data } = await api.post<Cancha>(`/canchas/${id}/habilitar`);
    return data;
  },
};

export const disponibilidadApi = {
  consultar: async (params: { fecha: string; deporte?: Deporte; horaInicio?: number }) => {
    const { data } = await api.get<DisponibilidadResponse>('/disponibilidad', { params });
    return data;
  },
};

export const reservasApi = {
  crear: async (input: {
    canchaId: string;
    fecha: string;
    horaInicio: number;
    metodoPago: MetodoPago;
  }) => {
    const { data } = await api.post<Reserva>('/reservas', input);
    return data;
  },
  cancelar: async (id: string) => {
    const { data } = await api.post<{ reserva: Reserva; aplicaReembolso: boolean }>(
      `/reservas/${id}/cancelar`
    );
    return data;
  },
  mias: async () => {
    const { data } = await api.get<Reserva[]>('/reservas/mis');
    return data;
  },
};
