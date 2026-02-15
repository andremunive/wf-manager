import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../auth.service';
import { environment } from '../../../../environments/environment';
import { ListClientsResponse } from '../../interfaces/client.interface';

export interface ListClientsFilters {
  name?: string;
  plan?: string;
  estado?: string;
  paid_from?: string;
  paid_to?: string;
}

/** Origen del cliente (paso 1 del flujo agregar) */
export interface OrigenPayload {
  origen: string;
  referido_por?: string;
}

/** Datos personales y contacto (paso 2 del flujo agregar) */
export interface DatosClientePayload {
  nombre: string;
  genero: string;
  fecha_nacimiento: string;
  whatsapp: string;
  email: string;
  barrio: string;
}

/** Body del POST create-client */
interface CreateClientBody {
  client: {
    name: string;
    whatsapp: string;
    email: string;
    gender: string;
    birthdate: string;
    neighborhood: string;
    status: string;
  };
  subscription: {
    plan: null;
    source: string;
    referral_name: string | null;
    notes: null;
    start_date: null;
    end_date: null;
    status: null;
    trainer_id: null;
  };
}

/** Solo atributos modificados para update-client (client y subscription opcionales) */
export interface UpdateClientPayload {
  client_id: string;
  client?: Partial<{
    name: string;
    whatsapp: string;
    email: string;
    gender: string;
    birthdate: string;
    neighborhood: string;
    status: string;
  }>;
  subscription?: Partial<{
    plan: string;
    status: string;
  }>;
}

@Injectable({
  providedIn: 'root',
})
export class ClientesService {
  private readonly baseUrl = `${environment.supabase.url}/functions/v1`;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
  ) {}

  /**
   * Lista de clientes (Edge Function list-clients).
   * Requiere usuario autenticado (Bearer token).
   * Filtros opcionales: name (búsqueda), plan ('3 Días' | '6 Días'), estado, paid_from, paid_to (YYYY-MM-DD).
   */
  getList(
    page: number = 1,
    pageSize: number = 20,
    filters?: ListClientsFilters,
  ): Observable<ListClientsResponse> {
    const session = this.authService.currentSession;
    const token = session?.access_token;
    if (!token) {
      return new Observable((subscriber) =>
        subscriber.error(new Error('No hay sesión activa')),
      );
    }
    const url = `${this.baseUrl}/list-clients`;
    const params: Record<string, string> = {
      page: String(page),
      page_size: String(pageSize),
    };
    if (filters?.name?.trim()) params['name'] = filters.name.trim();
    if (filters?.plan) params['plan'] = filters.plan;
    if (filters?.estado) params['estado'] = filters.estado;
    if (filters?.paid_from) params['paid_from'] = filters.paid_from;
    if (filters?.paid_to) params['paid_to'] = filters.paid_to;
    const headers = {
      apikey: environment.supabase.anonKey,
      Authorization: `Bearer ${token}`,
    };
    return this.http.get<ListClientsResponse>(url, { params, headers });
  }

  /**
   * Registra un nuevo cliente (Edge Function create-client).
   * Requiere usuario autenticado (Bearer token).
   */
  createClient(
    origen: OrigenPayload,
    datos: DatosClientePayload,
  ): Observable<unknown> {
    const session = this.authService.currentSession;
    const token = session?.access_token;
    if (!token) {
      return new Observable((subscriber) =>
        subscriber.error(new Error('No hay sesión activa')),
      );
    }
    const url = `${this.baseUrl}/create-client`;
    const headers = {
      apikey: environment.supabase.anonKey,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
    const body: CreateClientBody = {
      client: {
        name: datos.nombre,
        whatsapp: datos.whatsapp,
        email: datos.email,
        gender: datos.genero,
        birthdate: datos.fecha_nacimiento,
        neighborhood: datos.barrio,
        status: 'Active',
      },
      subscription: {
        plan: null,
        source: origen.origen,
        referral_name: origen.referido_por?.trim() || null,
        notes: null,
        start_date: null,
        end_date: null,
        status: null,
        trainer_id: null,
      },
    };
    return this.http.post<unknown>(url, body, { headers });
  }

  /**
   * Actualiza un cliente (Edge Function update-client).
   * Solo se envían los atributos modificados en client y/o subscription.
   */
  updateClient(payload: UpdateClientPayload): Observable<unknown> {
    const session = this.authService.currentSession;
    const token = session?.access_token;
    if (!token) {
      return new Observable((subscriber) =>
        subscriber.error(new Error('No hay sesión activa')),
      );
    }
    const url = `${this.baseUrl}/update-client`;
    const headers = {
      apikey: environment.supabase.anonKey,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
    const body: Record<string, unknown> = {
      client_id: payload.client_id,
    };
    if (payload.client && Object.keys(payload.client).length > 0) {
      body['client'] = payload.client;
    }
    if (payload.subscription && Object.keys(payload.subscription).length > 0) {
      body['subscription'] = payload.subscription;
    }
    return this.http.post<unknown>(url, body, { headers });
  }
}
