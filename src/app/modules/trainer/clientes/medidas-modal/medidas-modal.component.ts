import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';

export type MedidasOpcionPrincipal = 'comparar' | 'historial' | 'registrar';

@Component({
  selector: 'app-medidas-modal',
  templateUrl: './medidas-modal.component.html',
  styleUrls: ['./medidas-modal.component.scss'],
})
export class MedidasModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Output() close = new EventEmitter<void>();

  /** Opción principal seleccionada (Comparar, Historial, Registrar) */
  selectedOption: MedidasOpcionPrincipal | null = null;

  /** Por defecto Medidas corporales activo; al menos uno obligatorio */
  medidasCorporales = true;
  porcentajeGrasa = false;

  get canContinue(): boolean {
    return this.medidasCorporales || this.porcentajeGrasa;
  }

  get showRegistrarSection(): boolean {
    return this.selectedOption === 'registrar';
  }

  selectOption(opt: MedidasOpcionPrincipal): void {
    this.selectedOption = opt;
  }

  onBack(): void {
    this.selectedOption = null;
  }

  onContinuar(): void {
    if (!this.canContinue) return;
    // TODO: siguiente paso del flujo
    this.close.emit();
  }

  onClose(): void {
    this.close.emit();
  }

  onBackdropClick(): void {
    this.close.emit();
  }

  /** Evita que el clic en el panel cierre el modal */
  onPanelClick(event: Event): void {
    event.stopPropagation();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && !changes['isOpen'].currentValue) {
      this.selectedOption = null;
      this.medidasCorporales = true;
      this.porcentajeGrasa = false;
    }
  }
}
