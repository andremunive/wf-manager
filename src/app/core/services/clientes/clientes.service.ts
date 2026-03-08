import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { from, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { AuthService } from '../auth.service';
import { SupabaseService } from '../supabase.service';
import { environment } from '../../../../environments/environment';
import {
  BodyMeasurementRow,
  ClientStatusPercentagesResponse,
  FatMeasurementRow,
  ListClientsResponse,
  MedidasCorporalesPayload,
  PorcentajeGrasaPayload,
} from '../../interfaces/client.interface';

export interface ListClientsFilters {
  name?: string;
  plan?: string;
  estado?: string;
  paid_from?: string;
  paid_to?: string;
  trainer_id?: string;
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
  private readonly restUrl = `${environment.supabase.url}/rest/v1`;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private supabase: SupabaseService,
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
    if (filters?.trainer_id) params['trainer_id'] = filters.trainer_id;
    const headers = {
      apikey: environment.supabase.anonKey,
      Authorization: `Bearer ${token}`,
    };
    return this.http.get<ListClientsResponse>(url, { params, headers });
  }

  /**
   * Lista de planes (tabla plans). Usado para el modal Registrar pago.
   */
  getPlans(): Observable<{ id: string; name: string }[]> {
    const promise = this.supabase
      .getClient()
      .from('plans')
      .select('id, name');
    return from(promise).pipe(
      map((res) => {
        if (res.error) throw res.error;
        return (res.data ?? []) as { id: string; name: string }[];
      }),
    );
  }

  /**
   * Lista de entrenadores (tabla profiles con role = 'trainer').
   * Usado para el filtro por entrenador en la vista admin.
   */
  getTrainers(): Observable<{ id: string; full_name: string }[]> {
    const promise = this.supabase
      .getClient()
      .from('profiles')
      .select('id, full_name')
      .eq('role', 'trainer');
    return from(promise).pipe(
      map((res) => {
        if (res.error) throw res.error;
        return (res.data ?? []) as { id: string; full_name: string }[];
      }),
    );
  }

  /**
   * Porcentajes por estado de clientes (Edge Function client-status-percentages).
   * Requiere usuario autenticado (Bearer token).
   */
  getClientStatusPercentages(): Observable<ClientStatusPercentagesResponse> {
    const session = this.authService.currentSession;
    const token = session?.access_token;
    if (!token) {
      return new Observable((subscriber) =>
        subscriber.error(new Error('No hay sesión activa')),
      );
    }
    const url = `${this.baseUrl}/client-status-percentages`;
    const headers = {
      apikey: environment.supabase.anonKey,
      Authorization: `Bearer ${token}`,
    };
    return this.http.get<ClientStatusPercentagesResponse>(url, { headers });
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

  /**
   * Guarda medidas corporales (POST rest/v1/body_measurements).
   * Requiere usuario autenticado (Bearer token).
   */
  saveMedidasCorporales(payload: MedidasCorporalesPayload): Observable<unknown> {
    const session = this.authService.currentSession;
    const token = session?.access_token;
    if (!token) {
      return new Observable((subscriber) =>
        subscriber.error(new Error('No hay sesión activa')),
      );
    }
    const url = `${this.restUrl}/body_measurements`;
    const headers = {
      apikey: environment.supabase.anonKey,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
    return this.http.post<unknown>(url, payload, { headers });
  }

  /**
   * Guarda porcentaje de grasa (POST rest/v1/fat_measurements).
   * Incluye pliegues en mm y body_fat_percent (calculado). Requiere usuario autenticado.
   */
  savePorcentajeGrasa(payload: PorcentajeGrasaPayload): Observable<unknown> {
    const session = this.authService.currentSession;
    const token = session?.access_token;
    if (!token) {
      return new Observable((subscriber) =>
        subscriber.error(new Error('No hay sesión activa')),
      );
    }
    const url = `${this.restUrl}/fat_measurements`;
    const headers = {
      apikey: environment.supabase.anonKey,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
    return this.http.post<unknown>(url, payload, { headers });
  }

  /**
   * Últimas 5 medidas corporales del cliente (Supabase directo).
   * Orden: más reciente primero.
   */
  getHistorialBodyMeasurements(clientId: string): Observable<BodyMeasurementRow[]> {
    const promise = this.supabase
      .getClient()
      .from('body_measurements')
      .select('*')
      .eq('client_id', clientId)
      .order('measured_at', { ascending: false })
      .limit(5);
    return from(promise).pipe(
      map((res) => {
        if (res.error) throw res.error;
        return (res.data ?? []) as BodyMeasurementRow[];
      }),
    );
  }

  /**
   * Últimas 5 mediciones de porcentaje de grasa del cliente (Supabase directo).
   * Orden: más reciente primero.
   */
  getHistorialFatMeasurements(clientId: string): Observable<FatMeasurementRow[]> {
    const promise = this.supabase
      .getClient()
      .from('fat_measurements')
      .select('*')
      .eq('client_id', clientId)
      .order('measured_at', { ascending: false })
      .limit(5);
    return from(promise).pipe(
      map((res) => {
        if (res.error) throw res.error;
        return (res.data ?? []) as FatMeasurementRow[];
      }),
    );
  }
}
