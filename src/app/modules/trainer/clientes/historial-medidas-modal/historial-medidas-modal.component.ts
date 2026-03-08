import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { Observable } from 'rxjs';
import { ClientesService } from '../../../../core/services/clientes/clientes.service';
import type {
  BodyMeasurementRow,
  FatMeasurementRow,
} from '../../../../core/interfaces/client.interface';

type HistorialTipo = 'corporales' | 'grasa';

interface DetailEntry {
  label: string;
  value: string | number;
}

@Component({
  selector: 'app-historial-medidas-modal',
  templateUrl: './historial-medidas-modal.component.html',
  styleUrls: ['./historial-medidas-modal.component.scss'],
})
export class HistorialMedidasModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() tipo: HistorialTipo = 'corporales';
  @Input() clientId: string | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() backToMenu = new EventEmitter<void>();

  /** Lista de fechas (últimas 5) para la vista lista */
  list: (BodyMeasurementRow | FatMeasurementRow)[] = [];
  loading = false;
  error: string | null = null;

  /** Vista actual: lista de fechas o detalle de una medida */
  view: 'list' | 'detail' = 'list';
  /** Medida seleccionada para el detalle (mismo tipo que list) */
  selectedItem: BodyMeasurementRow | FatMeasurementRow | null = null;

  /** Clase para animación: zoom out en lista al ir a detalle */
  listZoomOut = false;
  /** Clase para animación: zoom in en detalle */
  detailZoomIn = false;

  constructor(private clientesService: ClientesService) {}

  get modalTitle(): string {
    if (this.view === 'detail' && this.selectedItem) {
      return this.formatDate(this.selectedItem.measured_at);
    }
    return this.tipo === 'corporales'
      ? 'Medidas corporales'
      : 'Porcentaje de grasa';
  }

  get isEmptyList(): boolean {
    return this.list.length === 0 && !this.loading && !this.error;
  }

  /** Fecha en formato DD/MM/YYYY */
  formatDate(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }

  /** Entradas para la vista detalle (label + valor) */
  get detailEntries(): DetailEntry[] {
    const item = this.selectedItem;
    if (!item) return [];
    if (this.tipo === 'corporales') {
      const b = item as BodyMeasurementRow;
      return [
        { label: 'Peso (kg)', value: b.weight },
        { label: 'Pecho (cm)', value: b.pecho },
        { label: 'Brazo izquierdo (cm)', value: b.brazo_izq },
        { label: 'Brazo derecho (cm)', value: b.brazo_der },
        { label: 'Abdomen (cm)', value: b.abdomen },
        { label: 'Glúteos (cm)', value: b.gluteos },
        { label: 'Muslo izquierdo (cm)', value: b.muslo_izq },
        { label: 'Muslo derecho (cm)', value: b.muslo_der },
        { label: 'Pantorrilla izquierda (cm)', value: b.pantorrilla_izq },
        { label: 'Pantorrilla derecha (cm)', value: b.pantorrilla_der },
      ];
    }
    const f = item as FatMeasurementRow;
    return [
      { label: 'Peso (kg)', value: f.weight },
      { label: 'Porcentaje de grasa (%)', value: f.body_fat_percent },
      { label: 'Bicipital (mm)', value: f.bicipital },
      { label: 'Tricipital (mm)', value: f.tricipital },
      { label: 'Subescapular (mm)', value: f.subescapular },
      { label: 'Pectoral (mm)', value: f.pectoral },
      { label: 'Midaxilar (mm)', value: f.midaxilar },
      { label: 'Abdominal (mm)', value: f.abdominal },
      { label: 'Suprailiaco (mm)', value: f.suprailiaco },
      { label: 'Cuadricipital (mm)', value: f.cuadricipital },
      { label: 'Peroneal (mm)', value: f.peroneal },
    ];
  }

  loadHistorial(): void {
    const cid = this.clientId?.trim();
    if (!cid) {
      this.list = [];
      this.error = 'No se especificó el cliente';
      return;
    }
    this.loading = true;
    this.error = null;
    const request: Observable<(BodyMeasurementRow | FatMeasurementRow)[]> =
      this.tipo === 'corporales'
        ? this.clientesService.getHistorialBodyMeasurements(cid)
        : this.clientesService.getHistorialFatMeasurements(cid);
    request.subscribe({
      next: (data) => {
        this.list = data ?? [];
        this.loading = false;
      },
      error: (err: unknown) => {
        this.loading = false;
        this.list = [];
        this.error =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message: string }).message)
            : 'Error al cargar el historial';
      },
    });
  }

  onSelectDate(item: BodyMeasurementRow | FatMeasurementRow): void {
    this.listZoomOut = true;
    setTimeout(() => {
      this.selectedItem = item;
      this.view = 'detail';
      this.listZoomOut = false;
      this.detailZoomIn = false;
      setTimeout(() => {
        this.detailZoomIn = true;
      }, 20);
    }, 300);
  }

  onBack(): void {
    this.detailZoomIn = false;
    this.listZoomOut = true;
    setTimeout(() => {
      this.view = 'list';
      this.selectedItem = null;
      this.listZoomOut = false;
    }, 200);
  }

  onClose(): void {
    this.close.emit();
  }

  onBackToMenu(): void {
    this.backToMenu.emit();
  }

  onBackdropClick(): void {
    this.close.emit();
  }

  onPanelClick(event: Event): void {
    event.stopPropagation();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue && this.clientId && this.tipo) {
      this.view = 'list';
      this.selectedItem = null;
      this.list = [];
      this.error = null;
      this.loadHistorial();
    }
  }
}
