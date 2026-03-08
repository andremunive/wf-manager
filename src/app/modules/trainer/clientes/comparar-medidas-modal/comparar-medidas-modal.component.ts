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
type CompararTipo = 'corporales' | 'grasa';

export interface ComparacionFila {
  label: string;
  valueOld: number;
  valueNew: number;
  trend: 'up' | 'down' | 'equal';
}

@Component({
  selector: 'app-comparar-medidas-modal',
  templateUrl: './comparar-medidas-modal.component.html',
  styleUrls: ['./comparar-medidas-modal.component.scss'],
})
export class CompararMedidasModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() tipo: CompararTipo = 'corporales';
  @Input() clientId: string | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() backToMenu = new EventEmitter<void>();
  @Output() comparar = new EventEmitter<
    [
      BodyMeasurementRow | FatMeasurementRow,
      BodyMeasurementRow | FatMeasurementRow,
    ]
  >();

  list: (BodyMeasurementRow | FatMeasurementRow)[] = [];
  loading = false;
  error: string | null = null;

  /** Máximo 2 medidas seleccionadas (orden: primera, segunda) */
  selectedItems: (BodyMeasurementRow | FatMeasurementRow)[] = [];

  /** Vista de resultado de comparación (tras elegir 2 medidas) */
  showingResult = false;
  /** Par ordenado: [más antigua, más reciente] */
  comparisonPair: [
    BodyMeasurementRow | FatMeasurementRow,
    BodyMeasurementRow | FatMeasurementRow,
  ] | null = null;
  comparisonRows: ComparacionFila[] = [];

  /** Etiquetas en español para medidas corporales (key → label) */
  private static readonly BODY_LABELS: Record<string, string> = {
    weight: 'Peso',
    pecho: 'Pecho',
    brazo_izq: 'Brazo izq',
    brazo_der: 'Brazo der',
    abdomen: 'Abdomen',
    gluteos: 'Glúteos',
    muslo_izq: 'Muslo izq',
    muslo_der: 'Muslo der',
    pantorrilla_izq: 'Pantorrilla izq',
    pantorrilla_der: 'Pantorrilla der',
  };

  /** Etiquetas en español para porcentaje de grasa */
  private static readonly FAT_LABELS: Record<string, string> = {
    weight: 'Peso',
    body_fat_percent: '% grasa',
    bicipital: 'Bicipital',
    tricipital: 'Tricipital',
    subescapular: 'Subescapular',
    pectoral: 'Pectoral',
    midaxilar: 'Midaxilar',
    abdominal: 'Abdominal',
    suprailiaco: 'Suprailiaco',
    cuadricipital: 'Cuadricipital',
    peroneal: 'Peroneal',
  };

  constructor(private clientesService: ClientesService) {}

  get modalTitle(): string {
    return this.tipo === 'corporales'
      ? 'Comparar medidas corporales'
      : 'Comparar porcentaje de grasa';
  }

  get isEmptyList(): boolean {
    return this.list.length === 0 && !this.loading && !this.error;
  }

  get canCompare(): boolean {
    return this.selectedItems.length === 2;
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

  /** Clave única para un ítem (id o measured_at) */
  private itemKey(item: BodyMeasurementRow | FatMeasurementRow): string {
    return (item as { id?: string }).id ?? item.measured_at;
  }

  /** Índice de selección (1 o 2) o null si no está seleccionado */
  getSelectionIndex(
    item: BodyMeasurementRow | FatMeasurementRow,
  ): number | null {
    const key = this.itemKey(item);
    const idx = this.selectedItems.findIndex((s) => this.itemKey(s) === key);
    return idx === -1 ? null : idx + 1;
  }

  isSelected(item: BodyMeasurementRow | FatMeasurementRow): boolean {
    return this.getSelectionIndex(item) != null;
  }

  toggleItem(item: BodyMeasurementRow | FatMeasurementRow): void {
    const key = this.itemKey(item);
    const pos = this.selectedItems.findIndex((s) => this.itemKey(s) === key);
    if (pos !== -1) {
      this.selectedItems = this.selectedItems.filter((_, i) => i !== pos);
      return;
    }
    if (this.selectedItems.length >= 2) return;
    this.selectedItems = [...this.selectedItems, item];
  }

  loadData(): void {
    const cid = this.clientId?.trim();
    if (!cid) {
      this.list = [];
      this.error = 'No se especificó el cliente';
      return;
    }
    this.loading = true;
    this.error = null;
    this.selectedItems = [];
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
            : 'Error al cargar las medidas';
      },
    });
  }

  onComparar(): void {
    if (!this.canCompare) return;
    const [a, b] = this.selectedItems;
    const dateA = new Date(a.measured_at).getTime();
    const dateB = new Date(b.measured_at).getTime();
    const oldest = dateA <= dateB ? a : b;
    const newest = dateA <= dateB ? b : a;
    this.comparisonPair = [oldest, newest];
    this.comparisonRows = this.buildComparisonRows(oldest, newest);
    this.showingResult = true;
  }

  /** Construye las filas de comparación (nombre, valor antiguo, valor nuevo, tendencia) */
  private buildComparisonRows(
    oldest: BodyMeasurementRow | FatMeasurementRow,
    newest: BodyMeasurementRow | FatMeasurementRow,
  ): ComparacionFila[] {
    const labels =
      this.tipo === 'corporales'
        ? CompararMedidasModalComponent.BODY_LABELS
        : CompararMedidasModalComponent.FAT_LABELS;
    const keys = Object.keys(labels);
    const rows: ComparacionFila[] = [];
    for (const key of keys) {
      const oldVal = (oldest as unknown as Record<string, number>)[key];
      const newVal = (newest as unknown as Record<string, number>)[key];
      if (oldVal == null || newVal == null) continue;
      const vo = Number(oldVal);
      const vn = Number(newVal);
      let trend: 'up' | 'down' | 'equal' = 'equal';
      if (vn > vo) trend = 'up';
      else if (vn < vo) trend = 'down';
      rows.push({
        label: labels[key],
        valueOld: vo,
        valueNew: vn,
        trend,
      });
    }
    return rows;
  }

  /** Formato de valor numérico (1-2 decimales) */
  formatValue(value: number): string {
    if (value == null || Number.isNaN(value)) return '—';
    if (this.tipo === 'grasa' && value === Math.round(value)) return String(value);
    const rounded = Math.round(value * 100) / 100;
    return rounded % 1 === 0 ? String(rounded) : rounded.toFixed(2);
  }

  onBackFromResult(): void {
    this.showingResult = false;
    this.comparisonPair = null;
    this.comparisonRows = [];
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
      this.list = [];
      this.selectedItems = [];
      this.showingResult = false;
      this.comparisonPair = null;
      this.comparisonRows = [];
      this.error = null;
      this.loadData();
    }
  }

  /** Fecha de la medida más antigua (para cabecera de columna) */
  get oldestDateLabel(): string {
    return this.comparisonPair ? this.formatDate(this.comparisonPair[0].measured_at) : '';
  }

  /** Fecha de la medida más reciente (para cabecera de columna) */
  get newestDateLabel(): string {
    return this.comparisonPair ? this.formatDate(this.comparisonPair[1].measured_at) : '';
  }
}
