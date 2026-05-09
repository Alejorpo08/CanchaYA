/**
 * Store global de autenticación con Zustand.
 * Persiste el token y los datos del usuario en localStorage.
 */
import { create } from 'zustand';
import { api } from '../lib/api';
import type { Usuario, AuthResponse } from '../types';

interface AuthState {
  usuario: Usuario | null;
  token: string | null;
  loading: boolean;

  login: (correo: string, password: string) => Promise<void>;
  register: (data: {
    nombre: string;
    correo: string;
    telefono: string;
    password: string;
  }) => Promise<void>;
  logout: () => void;
  hydrate: () => Promise<void>;
}

const TOKEN_KEY = 'canchaya:token';
const USER_KEY = 'canchaya:user';

export const useAuthStore = create<AuthState>((set) => ({
  usuario: JSON.parse(localStorage.getItem(USER_KEY) || 'null'),
  token: localStorage.getItem(TOKEN_KEY),
  loading: false,

  login: async (correo, password) => {
    set({ loading: true });
    try {
      const { data } = await api.post<AuthResponse>('/auth/login', { correo, password });
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.usuario));
      set({ token: data.token, usuario: data.usuario });
    } finally {
      set({ loading: false });
    }
  },

  register: async (input) => {
    set({ loading: true });
    try {
      const { data } = await api.post<AuthResponse>('/auth/register', input);
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.usuario));
      set({ token: data.token, usuario: data.usuario });
    } finally {
      set({ loading: false });
    }
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    set({ token: null, usuario: null });
  },

  hydrate: async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    try {
      const { data } = await api.get<Usuario>('/auth/me');
      set({ usuario: data });
      localStorage.setItem(USER_KEY, JSON.stringify(data));
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      set({ token: null, usuario: null });
    }
  },
}));
