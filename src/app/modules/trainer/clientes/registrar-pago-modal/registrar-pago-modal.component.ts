import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ClientesService } from '../../../../core/services/clientes/clientes.service';
import { PagosService } from '../../../../core/services/pagos.service';

export type MetodoPagoRegistrar = 'transferencia' | 'efectivo';

@Component({
  selector: 'app-registrar-pago-modal',
  templateUrl: './registrar-pago-modal.component.html',
  styleUrls: ['./registrar-pago-modal.component.scss'],
})
export class RegistrarPagoModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() clientId: string | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() registered = new EventEmitter<void>();

  fechaPago = '';
  planId = '';
  metodoPago: MetodoPagoRegistrar | '' = '';
  cupon = '';

  loadingPlans = false;
  plans: { id: string; name: string }[] = [];
  loadError = false;
  submitting = false;

  constructor(
    private clientesService: ClientesService,
    private pagosService: PagosService,
    private snackBar: MatSnackBar,
  ) {}

  get canRegister(): boolean {
    if (!this.fechaPago?.trim()) return false;
    if (!this.planId?.trim()) return false;
    if (!this.metodoPago) return false;
    return true;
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
    if (!this.canRegister || !this.clientId || this.submitting) return;
    this.submitting = true;
    const couponCode = this.cupon?.trim() || null;
    this.pagosService
      .createPaymentCompleted(
        this.clientId,
        this.fechaPago.trim(),
        this.metodoPago as MetodoPagoRegistrar,
        couponCode,
        '',
        this.planId,
      )
      .subscribe({
        next: () => {
          this.submitting = false;
          this.registered.emit();
        },
        error: (err) => {
          this.submitting = false;
          console.error('admin-create-payment-completed error:', err);
          const msg = err?.error?.message ?? err?.error?.error ?? err?.message ?? 'Error al registrar el pago.';
          this.snackBar.open(String(msg), '', {
            duration: 5000,
            verticalPosition: 'top',
            horizontalPosition: 'center',
          });
        },
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue && this.clientId) {
      this.fechaPago = '';
      this.planId = '';
      this.metodoPago = '';
      this.cupon = '';
      this.plans = [];
      this.loadError = false;
      this.loadPlans();
    }
  }

  private loadPlans(): void {
    this.loadingPlans = true;
    this.clientesService.getPlans().subscribe({
      next: (list) => {
        this.plans = list;
        this.loadingPlans = false;
      },
      error: () => {
        this.loadError = true;
        this.loadingPlans = false;
      },
    });
  }
}
