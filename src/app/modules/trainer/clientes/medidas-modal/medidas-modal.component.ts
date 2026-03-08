import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';

export type MedidasOpcionPrincipal = 'comparar' | 'historial' | 'registrar';

@Component({
  selector: 'app-medidas-modal',
  templateUrl: './medidas-modal.component.html',
  styleUrls: ['./medidas-modal.component.scss'],
})
export class MedidasModalComponent implements OnChanges {
  @Input() isOpen = false;
  /** Si se pasa, al abrir el modal se selecciona esta opción (ej. 'historial' al volver desde el modal de historial) */
  @Input() openWithOption: MedidasOpcionPrincipal | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() registrarMedidas = new EventEmitter<'corporales' | 'grasa' | 'ambos'>();
  @Output() verHistorial = new EventEmitter<'corporales' | 'grasa'>();
  @Output() compararMedidas = new EventEmitter<'corporales' | 'grasa'>();

  /** Opción principal seleccionada (Comparar, Historial, Registrar) */
  selectedOption: MedidasOpcionPrincipal | null = null;

  /** Registrar: pueden elegirse una o ambas opciones */
  medidasCorporales = true;
  porcentajeGrasa = false;

  /** Historial / Comparar: solo una opción (radio) */
  historialTipo: 'corporales' | 'grasa' = 'corporales';
  compararTipo: 'corporales' | 'grasa' = 'corporales';

  get canContinue(): boolean {
    return this.medidasCorporales || this.porcentajeGrasa;
  }

  toggleMedidasCorporales(): void {
    this.medidasCorporales = !this.medidasCorporales;
  }

  togglePorcentajeGrasa(): void {
    this.porcentajeGrasa = !this.porcentajeGrasa;
  }

  get showRegistrarSection(): boolean {
    return this.selectedOption === 'registrar';
  }

  get showHistorialSection(): boolean {
    return this.selectedOption === 'historial';
  }

  get showCompararSection(): boolean {
    return this.selectedOption === 'comparar';
  }

  get showExpandSection(): boolean {
    return this.showRegistrarSection || this.showHistorialSection || this.showCompararSection;
  }

  selectHistorialCorporales(): void {
    this.historialTipo = 'corporales';
  }

  selectHistorialGrasa(): void {
    this.historialTipo = 'grasa';
  }

  onContinuarHistorial(): void {
    this.verHistorial.emit(this.historialTipo);
  }

  selectCompararCorporales(): void {
    this.compararTipo = 'corporales';
  }

  selectCompararGrasa(): void {
    this.compararTipo = 'grasa';
  }

  onContinuarComparar(): void {
    this.compararMedidas.emit(this.compararTipo);
  }

  selectOption(opt: MedidasOpcionPrincipal): void {
    this.selectedOption = opt;
  }

  onBack(): void {
    this.selectedOption = null;
  }

  onContinuar(): void {
    if (!this.canContinue) return;
    if (this.medidasCorporales && this.porcentajeGrasa) this.registrarMedidas.emit('ambos');
    else if (this.medidasCorporales) this.registrarMedidas.emit('corporales');
    else this.registrarMedidas.emit('grasa');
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
    const isOpenChange = changes['isOpen'];
    const openWithChange = changes['openWithOption'];
    if (isOpenChange && !isOpenChange.currentValue) {
      this.selectedOption = null;
      this.medidasCorporales = true;
      this.porcentajeGrasa = false;
      this.historialTipo = 'corporales';
      this.compararTipo = 'corporales';
    }
    if (isOpenChange?.currentValue && openWithChange?.currentValue != null) {
      this.selectedOption = this.openWithOption;
    }
  }

  get continuarLabel(): string {
    if (this.medidasCorporales && this.porcentajeGrasa) return 'Continuar (ambos)';
    return 'Continuar';
  }
}
