export type Rol = 'USUARIO' | 'ADMINISTRADOR';

export interface Usuario {
  id: string;
  nombre: string;
  correo: string;
  rol: Rol;
}

export interface AuthResponse {
  token: string;
  usuario: Usuario;
}

export interface ApiError {
  error: string;
  message: string;
  details?: Record<string, string[] | undefined>;
}

export type Deporte = 'FUTBOL' | 'BALONCESTO' | 'TENIS' | 'VOLEIBOL';
export type EstadoCancha = 'HABILITADA' | 'DESHABILITADA';
export type EstadoReserva = 'CONFIRMADA' | 'CANCELADA' | 'COMPLETADA' | 'PENDIENTE_PAGO';
export type EstadoPago = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' | 'REEMBOLSADO';
export type MetodoPago = 'TARJETA_CREDITO' | 'TARJETA_DEBITO' | 'PSE';

export interface Cancha {
  id: string;
  nombre: string;
  deporte: Deporte;
  capacidad: number;
  tarifaHora: string; // viene como Decimal serializado
  descripcion?: string | null;
  fotoUrl?: string | null;
  estado: EstadoCancha;
}

export type EstadoFranja = 'DISPONIBLE' | 'OCUPADA' | 'FUERA_DE_HORARIO';

export interface FranjaDisponibilidad {
  horaInicio: number;
  horaFin: number;
  tarifa: number;
  estado: EstadoFranja;
}

export interface CanchaDisponibilidad {
  canchaId: string;
  nombre: string;
  deporte: Deporte;
  capacidad: number;
  fotoUrl: string | null;
  franjas: FranjaDisponibilidad[];
}

export interface Pago {
  id: string;
  monto: string;
  metodo: MetodoPago;
  estado: EstadoPago;
  referenciaExterna?: string | null;
}

export interface Reserva {
  id: string;
  codigo: string;
  canchaId: string;
  fecha: string;
  horaInicio: number;
  horaFin: number;
  tarifa: string;
  estado: EstadoReserva;
  cancha: Cancha;
  pagos: Pago[];
  canceladaEn?: string | null;
}
