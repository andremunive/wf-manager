import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { PagosService } from '../../../../core/services/pagos.service';

export type ReportePagoMode = 'pendiente' | 'abono';

export type MetodoPago = 'transferencia' | 'efectivo';

export interface ReportePagoPayload {
  fecha?: string;
  valor?: number;
  /** En abono: siempre enviado cuando hay valor; create-payment o add-payment-abono */
  metodoPago?: MetodoPago;
  /** Presente cuando hay payment_id; se envía a add-payment-abono */
  paymentId?: string;
}

@Component({
  selector: 'app-reporte-pago-modal',
  templateUrl: './reporte-pago-modal.component.html',
  styleUrls: ['./reporte-pago-modal.component.scss'],
})
export class ReportePagoModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() mode: ReportePagoMode = 'pendiente';
  /** Necesario en modo abono para cargar el saldo (get-client-balance) */
  @Input() clientId: string | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() registrar = new EventEmitter<ReportePagoPayload>();

  fechaPago = '';
  valorAbono = '';
  /** Método de pago en modo abono (siempre requerido en abono) */
  metodoPago: MetodoPago | '' = '';

  loadingBalance = false;
  /** Saldo pendiente (remaining) del cliente; null mientras carga o si no aplica */
  balanceRemaining: number | null = null;
  /** Si el GET get-client-balance devolvió payment_id */
  hasPaymentId = false;
  /** payment_id cuando existe (para enviar a add-payment-abono) */
  paymentId: string | null = null;

  constructor(private pagosService: PagosService) {}

  get titulo(): string {
    return this.mode === 'pendiente'
      ? 'Reporte de pendiente'
      : 'Reporte de abono';
  }

  /** Subtítulo en modo abono: "Saldo [remaining]" */
  get saldoSubtitle(): string {
    if (this.mode !== 'abono') return '';
    if (this.loadingBalance) return '';
    if (this.balanceRemaining === null) return 'Saldo —';
    return `Saldo ${this.balanceRemaining}`;
  }

  /** Mostrar campo fecha: pendiente siempre; abono solo cuando no hay payment_id */
  get mostrarFecha(): boolean {
    return this.mode === 'pendiente' || (this.mode === 'abono' && !this.hasPaymentId);
  }

  get canRegister(): boolean {
    if (this.mode === 'pendiente') {
      return !!this.fechaPago?.trim();
    }
    if (this.mode === 'abono') {
      const n = parseFloat(this.valorAbono);
      if (Number.isNaN(n) || n <= 0) return false;
      if (
        this.balanceRemaining != null &&
        this.balanceRemaining > 0 &&
        n > this.balanceRemaining
      ) {
        return false;
      }
      if (!this.metodoPago) return false;
      if (this.hasPaymentId) return true;
      return !!this.fechaPago?.trim();
    }
    return true;
  }

  /** Mensaje de error si el abono supera el saldo */
  get abonoError(): string {
    if (
      this.mode !== 'abono' ||
      this.balanceRemaining == null ||
      this.balanceRemaining <= 0
    )
      return '';
    const n = parseFloat(this.valorAbono);
    if (Number.isNaN(n) || n <= this.balanceRemaining) return '';
    return `El abono no puede ser mayor al saldo (${this.balanceRemaining})`;
  }

  onClose(): void {
    this.close.emit();
  }

  onBackdropClick(): void {
    this.close.emit();
  }

  onPanelClick(event: Event): void {
    event.stopPropagation();
  }

  onRegistrar(): void {
    if (!this.canRegister) return;
    const payload: ReportePagoPayload = {};
    if (this.mode === 'pendiente') {
      payload.fecha = this.fechaPago.trim();
    }
    if (this.mode === 'abono') {
      payload.valor = parseFloat(this.valorAbono);
      payload.metodoPago = this.metodoPago as MetodoPago;
      if (this.hasPaymentId && this.paymentId) {
        payload.paymentId = this.paymentId;
      } else {
        payload.fecha = this.fechaPago.trim();
      }
    }
    this.registrar.emit(payload);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue) {
      this.fechaPago = '';
      this.valorAbono = '';
      this.metodoPago = '';
      this.balanceRemaining = null;
      this.hasPaymentId = false;
      this.paymentId = null;
      if (this.mode === 'abono' && this.clientId) {
        this.loadBalance();
      }
    }
  }

  private loadBalance(): void {
    if (!this.clientId) return;
    this.loadingBalance = true;
    this.balanceRemaining = null;
    this.hasPaymentId = false;
    this.paymentId = null;
    this.pagosService.getClientBalance(this.clientId).subscribe({
      next: (res) => {
        this.balanceRemaining = res.remaining ?? null;
        const pid = res.payment_id?.trim();
        this.hasPaymentId = !!pid;
        this.paymentId = pid || null;
        this.loadingBalance = false;
      },
      error: () => {
        this.balanceRemaining = null;
        this.hasPaymentId = false;
        this.paymentId = null;
        this.loadingBalance = false;
      },
    });
  }
}
