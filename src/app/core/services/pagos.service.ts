import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

/** Body para reportar como pendiente: client_id y start_date (fecha de pago) */
export interface ReportarPendienteBody {
  client_id: string;
  start_date: string;
}

/** Body para create-payment con abono inicial (sin payment_id) */
export interface CreatePaymentAbonoBody {
  client_id: string;
  start_date: string;
  amount: number;
  payment_method: 'transferencia' | 'efectivo';
}

/** Respuesta GET get-client-balance */
export interface GetClientBalanceResponse {
  ok: boolean;
  client_id?: string;
  remaining: number;
  has_open_payment?: boolean;
  total?: number;
  status?: string;
  due_date?: string;
  payment_id?: string;
  start_date?: string;
  paid_amount?: number;
}

/** Body para POST add-payment-abono (cuando ya existe payment_id) */
export interface AddPaymentAbonoBody {
  payment_id: string;
  amount: number;
  method: 'transferencia' | 'efectivo';
}

/** Body para POST create-abono-direct (primer abono, sin payment_id) */
export interface CreateAbonoDirectBody {
  client_id: string;
  start_date: string;
  amount: number;
  method: 'transferencia' | 'efectivo';
}

/** Body para POST admin-create-payment-completed (pago completo con plan) */
export interface CreatePaymentCompletedBody {
  client_id: string;
  start_date: string;
  method: 'transferencia' | 'efectivo';
  coupon_code: string | null;
  notes: string;
  plan_id: string;
}

@Injectable({
  providedIn: 'root',
})
export class PagosService {
  private readonly baseUrl = `${environment.supabase.url}/functions/v1`;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
  ) {}

  /**
   * Reporta al usuario como pendiente de pago.
   * POST create-payment con client_id y start_date (fecha de pago).
   */
  reportarPendiente(clientId: string, startDate: string): Observable<unknown> {
    const session = this.authService.currentSession;
    const token = session?.access_token;
    if (!token) {
      return new Observable((subscriber) =>
        subscriber.error(new Error('No hay sesión activa')),
      );
    }
    const url = `${this.baseUrl}/create-payment`;
    const headers = {
      apikey: environment.supabase.anonKey,
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
    const body: ReportarPendienteBody = {
      client_id: clientId,
      start_date: startDate,
    };
    return this.http.post<unknown>(url, body, { headers });
  }

  /**
   * Primer abono (cuando get-client-balance no devuelve payment_id).
   * POST create-abono-direct con client_id, start_date, amount, method.
   */
  createPartialPayment(
    clientId: string,
    startDate: string,
    amount: number,
    method: 'transferencia' | 'efectivo',
  ): Observable<unknown> {
    const session = this.authService.currentSession;
    const token = session?.access_token;
    if (!token) {
      return new Observable((subscriber) =>
        subscriber.error(new Error('No hay sesión activa')),
      );
    }
    const url = `${this.baseUrl}/create-abono-direct`;
    const headers = {
      apikey: environment.supabase.anonKey,
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
    const body: CreateAbonoDirectBody = {
      client_id: clientId,
      start_date: startDate,
      amount,
      method,
    };
    return this.http.post<unknown>(url, body, { headers });
  }

  /**
   * Obtiene el saldo del cliente (remaining) para el flujo de reportar abono.
   * GET get-client-balance?client_id=xxx
   */
  getClientBalance(clientId: string): Observable<GetClientBalanceResponse> {
    const session = this.authService.currentSession;
    const token = session?.access_token;
    if (!token) {
      return new Observable((subscriber) =>
        subscriber.error(new Error('No hay sesión activa')),
      );
    }
    const url = `${this.baseUrl}/get-client-balance`;
    const params = { client_id: clientId };
    const headers = {
      apikey: environment.supabase.anonKey,
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
    return this.http.get<GetClientBalanceResponse>(url, { params, headers });
  }

  /**
   * Registra un abono sobre un pago existente (cuando hay payment_id).
   * POST add-payment-abono con payment_id, amount y method.
   */
  addPaymentAbono(
    paymentId: string,
    amount: number,
    method: 'transferencia' | 'efectivo',
  ): Observable<unknown> {
    const session = this.authService.currentSession;
    const token = session?.access_token;
    if (!token) {
      return new Observable((subscriber) =>
        subscriber.error(new Error('No hay sesión activa')),
      );
    }
    const url = `${this.baseUrl}/add-payment-abono`;
    const headers = {
      apikey: environment.supabase.anonKey,
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
    const body: AddPaymentAbonoBody = {
      payment_id: paymentId,
      amount,
      method,
    };
    return this.http.post<unknown>(url, body, { headers });
  }

  /**
   * Registra un pago completo con plan (admin-create-payment-completed).
   * POST admin-create-payment-completed con client_id, start_date, method, coupon_code, notes, plan_id.
   */
  createPaymentCompleted(
    clientId: string,
    startDate: string,
    method: 'transferencia' | 'efectivo',
    couponCode: string | null,
    notes: string,
    planId: string,
  ): Observable<unknown> {
    const session = this.authService.currentSession;
    const token = session?.access_token;
    if (!token) {
      return new Observable((subscriber) =>
        subscriber.error(new Error('No hay sesión activa')),
      );
    }
    const url = `${this.baseUrl}/admin-create-payment-completed`;
    const headers = {
      apikey: environment.supabase.anonKey,
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
    const body: CreatePaymentCompletedBody = {
      client_id: clientId,
      start_date: startDate,
      method,
      coupon_code: couponCode,
      notes,
      plan_id: planId,
    };
    return this.http.post<unknown>(url, body, { headers });
  }
}
