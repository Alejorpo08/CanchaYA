/**
 * Servicio de llamadas a la API de reportes (admin).
 */
import { api } from './api';
import type { Deporte, EstadoReserva } from '../types';

export interface RangoFechas {
  desde: string; // YYYY-MM-DD
  hasta: string; // YYYY-MM-DD
}

export interface ResumenGeneral {
  rango: { desde: string; hasta: string };
  totalReservas: number;
  confirmadas: number;
  canceladas: number;
  completadas: number;
  canchasHabilitadas: number;
  ingresosTotales: number;
  reembolsosTotales: number;
  ingresosNetos: number;
  ocupacionPromedio: number;
}

export interface OcupacionCancha {
  canchaId: string;
  nombre: string;
  deporte: Deporte;
  reservas: number;
  ingresos: number;
  ocupacion: number;
}

export interface IngresoDia {
  dia: string;
  ingresos: number;
  reservas: number;
}

export interface ListadoReservasResp {
  page: number;
  pageSize: number;
  total: number;
  pages: number;
  reservas: Array<{
    id: string;
    codigo: string;
    fecha: string;
    horaInicio: number;
    horaFin: number;
    tarifa: string;
    estado: EstadoReserva;
    cancha: { nombre: string; deporte: Deporte };
    usuario: { nombre: string; correo: string };
    pagos: Array<{ estado: string; monto: string; metodo: string }>;
  }>;
}

export const reportesApi = {
  resumen: async (rango: RangoFechas) =>
    (await api.get<ResumenGeneral>('/reportes/resumen', { params: rango })).data,
  ocupacion: async (rango: RangoFechas) =>
    (await api.get<OcupacionCancha[]>('/reportes/ocupacion', { params: rango })).data,
  ingresos: async (rango: RangoFechas) =>
    (await api.get<IngresoDia[]>('/reportes/ingresos', { params: rango })).data,
  reservas: async (
    params: RangoFechas & {
      estado?: EstadoReserva;
      deporte?: Deporte;
      canchaId?: string;
      page?: number;
      pageSize?: number;
    }
  ) => (await api.get<ListadoReservasResp>('/reportes/reservas', { params })).data,
};
