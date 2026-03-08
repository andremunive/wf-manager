import { Component, EventEmitter, Input, Output } from '@angular/core';

export type PagoOpcion = 'marcar_pendiente' | 'registrar_abono' | 'registrar_pago';

@Component({
  selector: 'app-pago-modal',
  templateUrl: './pago-modal.component.html',
  styleUrls: ['./pago-modal.component.scss'],
})
export class PagoModalComponent {
  @Input() isOpen = false;
  @Output() close = new EventEmitter<void>();
  @Output() marcarPendiente = new EventEmitter<void>();
  @Output() registrarAbono = new EventEmitter<void>();
  @Output() registrarPago = new EventEmitter<void>();
  @Output() finalizarUsuario = new EventEmitter<void>();

  onClose(): void {
    this.close.emit();
  }

  onBackdropClick(): void {
    this.close.emit();
  }

  onPanelClick(event: Event): void {
    event.stopPropagation();
  }

  onMarcarPendiente(): void {
    this.marcarPendiente.emit();
  }

  onRegistrarAbono(): void {
    this.registrarAbono.emit();
  }

  onRegistrarPago(): void {
    this.registrarPago.emit();
  }

  onFinalizarUsuario(): void {
    this.finalizarUsuario.emit();
  }
}
