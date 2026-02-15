import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ClientesService, ListClientsFilters } from '../../../core/services/clientes/clientes.service';
import { Client } from '../../../core/interfaces/client.interface';
import { OrigenClienteFormValue } from './origen-cliente-modal/origen-cliente-modal.component';
import { ClienteParaEditar, DatosClienteFormValue } from './datos-cliente-modal/datos-cliente-modal.component';

export type GeneroCliente = 'masculino' | 'femenino';

export interface ClienteRow {
  client_id: string;
  genero: GeneroCliente;
  nombre: string;
  fechaNacimiento: string;
  plan: string;
  fechaVencimiento: string;
  estado: 'Activo' | 'Vencido' | 'Por vencer';
  whatsapp?: string;
  email?: string;
  barrio?: string;
}

@Component({
  selector: 'app-clientes',
  templateUrl: './clientes.component.html',
  styleUrls: ['./clientes.component.scss'],
})
export class ClientesComponent implements OnInit, OnDestroy {
  planOptions: (string | null)[] = [null, '3 Días', '6 Días'];
  estadoOptions: (string | null)[] = [
    null,
    'Activo',
    'Por vencer',
    'Vence hoy',
    'Vencido',
  ];

  planOpen = false;
  estadoOpen = false;
  fechaPagoOpen = false;

  selectedPlan: string | null = null;
  selectedEstado: string | null = null;
  fechaDesde = '';
  fechaHasta = '';
  searchTerm = '';

  actionsMenuOpenIndex: number | null = null;
  readonly actionsMenuOptions = ['Editar', 'Medidas', 'Pago', 'Ver'];

  medidasModalOpen = false;
  origenClienteModalOpen = false;
  /** Datos del paso "Origen" del flujo agregar cliente (para enviar al back después) */
  agregarClienteOrigen: OrigenClienteFormValue | null = null;
  datosClienteModalOpen = false;
  agregarClienteDatos: DatosClienteFormValue | null = null;
  /** Cliente en edición (al abrir modal desde "Editar") */
  clienteParaEditar: ClienteParaEditar | null = null;

  clientes: ClienteRow[] = [];
  loadingClientes = false;
  totalItems = 0;
  totalPages = 1;

  /** Cantidad de filas del skeleton de la tabla (desktop) */
  readonly skeletonTableRows = Array(8).fill(0);
  /** Cantidad de cards del skeleton móvil */
  readonly skeletonCards = Array(4).fill(0);

  private searchSubject = new Subject<string>();
  private searchSubscription?: Subscription;

  constructor(private clientesService: ClientesService) {}

  ngOnInit(): void {
    this.loadClientes();
    this.searchSubscription = this.searchSubject
      .pipe(debounceTime(400), distinctUntilChanged())
      .subscribe(() => {
        this.currentPage = 1;
        this.loadClientes();
      });
  }

  ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
  }

  private getFilters(): ListClientsFilters {
    const f: ListClientsFilters = {};
    if (this.searchTerm?.trim()) f.name = this.searchTerm.trim();
    if (this.selectedPlan) f.plan = this.selectedPlan;
    if (this.selectedEstado) f.estado = this.selectedEstado;
    if (this.fechaDesde) f.paid_from = this.fechaDesde;
    if (this.fechaHasta) f.paid_to = this.fechaHasta;
    return f;
  }

  loadClientes(): void {
    this.loadingClientes = true;
    this.clientesService
      .getList(this.currentPage, this.pageSize, this.getFilters())
      .subscribe({
      next: (response) => {
        this.clientes = response.data.map((c) => this.mapClientToRow(c));
        this.totalItems = response.total;
        this.totalPages = response.total_pages;
        this.loadingClientes = false;
      },
      error: (err: unknown) => {
        // No acceder a err.stack: en HMR a veces err puede ser null
        console.error('list-clients error:', err != null ? err : 'Error desconocido');
        this.loadingClientes = false;
      },
    });
  }

  private mapClientToRow(c: Client): ClienteRow {
    const genero: GeneroCliente =
      c.genero?.toLowerCase() === 'femenino' ? 'femenino' : 'masculino';
    const estado = (
      c.estado === 'Activo' ||
      c.estado === 'Vencido' ||
      c.estado === 'Por vencer'
        ? c.estado
        : 'Activo'
    ) as ClienteRow['estado'];
    return {
      client_id: c.client_id,
      genero,
      nombre: c.nombre,
      fechaNacimiento: c.fecha_nacimiento,
      plan: c.plan,
      fechaVencimiento: c.fecha_vencimiento ?? '',
      estado,
      whatsapp: c.whatsapp,
      email: c.email,
      barrio: c.barrio,
    };
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (
      !target.closest('.clientes__filter-dropdown-wrap') &&
      !target.closest('.clientes__actions-dropdown-wrap')
    ) {
      this.closeAllDropdowns();
    }
  }

  togglePlan(event: Event): void {
    event.stopPropagation();
    this.planOpen = !this.planOpen;
    if (this.planOpen) {
      this.estadoOpen = false;
      this.fechaPagoOpen = false;
    }
  }

  toggleEstado(event: Event): void {
    event.stopPropagation();
    this.estadoOpen = !this.estadoOpen;
    if (this.estadoOpen) {
      this.planOpen = false;
      this.fechaPagoOpen = false;
    }
  }

  toggleFechaPago(event: Event): void {
    event.stopPropagation();
    this.fechaPagoOpen = !this.fechaPagoOpen;
    if (this.fechaPagoOpen) {
      this.planOpen = false;
      this.estadoOpen = false;
    }
  }

  closeAllDropdowns(): void {
    this.planOpen = false;
    this.estadoOpen = false;
    this.fechaPagoOpen = false;
    this.actionsMenuOpenIndex = null;
  }

  toggleActionsMenu(event: Event, index: number): void {
    event.stopPropagation();
    this.actionsMenuOpenIndex =
      this.actionsMenuOpenIndex === index ? null : index;
    if (this.actionsMenuOpenIndex !== null) {
      this.planOpen = false;
      this.estadoOpen = false;
      this.fechaPagoOpen = false;
    }
  }

  onActionClick(option: string, rowIndex: number): void {
    if (option === 'Medidas') {
      this.actionsMenuOpenIndex = null;
      this.medidasModalOpen = true;
    }
    if (option === 'Editar') {
      const row = this.clientes[rowIndex];
      if (row) {
        this.clienteParaEditar = {
          client_id: row.client_id,
          nombre: row.nombre,
          genero: row.genero,
          fecha_nacimiento: row.fechaNacimiento,
          whatsapp: row.whatsapp ?? '',
          email: row.email ?? '',
          barrio: row.barrio ?? '',
        };
        this.actionsMenuOpenIndex = null;
        this.datosClienteModalOpen = true;
      }
    }
    // Pago, Ver: sin implementar
  }

  openMedidasModal(): void {
    this.medidasModalOpen = true;
  }

  closeMedidasModal(): void {
    this.medidasModalOpen = false;
  }

  openOrigenClienteModal(): void {
    this.origenClienteModalOpen = true;
  }

  closeOrigenClienteModal(): void {
    this.origenClienteModalOpen = false;
  }

  onOrigenClienteContinuar(payload: OrigenClienteFormValue): void {
    this.agregarClienteOrigen = payload;
    this.clienteParaEditar = null;
    this.closeOrigenClienteModal();
    this.datosClienteModalOpen = true;
  }

  closeDatosClienteModal(): void {
    this.datosClienteModalOpen = false;
    this.clienteParaEditar = null;
  }

  onClienteRegistrado(): void {
    this.closeDatosClienteModal();
    this.agregarClienteOrigen = null;
    this.agregarClienteDatos = null;
    this.loadClientes();
  }

  onClienteGuardado(_payload: ClienteParaEditar): void {
    this.closeDatosClienteModal();
    this.loadClientes();
    // TODO: llamar endpoint update-client cuando exista
  }

  selectPlan(opt: string | null): void {
    this.selectedPlan = opt;
    this.planOpen = false;
    this.currentPage = 1;
    this.loadClientes();
  }

  selectEstado(opt: string | null): void {
    this.selectedEstado = opt;
    this.estadoOpen = false;
    this.currentPage = 1;
    this.loadClientes();
  }

  applyFechaPago(): void {
    this.fechaPagoOpen = false;
    this.currentPage = 1;
    this.loadClientes();
  }

  onSearchChange(): void {
    this.searchSubject.next(this.searchTerm);
  }

  formatDateDisplay(value: string): string {
    if (!value) return '';
    const d = new Date(value + 'T00:00:00');
    if (isNaN(d.getTime())) return value;
    return d.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  get fechaPagoDisplay(): string {
    const desde = this.formatDateDisplay(this.fechaDesde);
    const hasta = this.formatDateDisplay(this.fechaHasta);
    if (!desde && !hasta) return 'Fecha de pago';
    if (!desde) return '... - ' + hasta;
    if (!hasta) return desde + ' - ...';
    return desde + ' - ' + hasta;
  }

  metrics = {
    activos: { count: 24, percent: 72 },
    pendientes: { count: 6, percent: 18 },
    retirados: { count: 3, percent: 10 },
  };

  // Paginación (valores de total/totalPages vienen del backend)
  currentPage = 1;
  pageSize = 10;
  pageSizeOptions = [10, 20, 50, 100];

  get resultadoFrom(): number {
    if (this.totalItems === 0) return 0;
    return (this.currentPage - 1) * this.pageSize + 1;
  }

  get resultadoTo(): number {
    const to = this.currentPage * this.pageSize;
    return Math.min(to, this.totalItems);
  }

  get pageNumbers(): number[] {
    const total = this.totalPages;
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, this.currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(total, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) start = Math.max(1, end - maxVisible + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }

  setPage(page: number): void {
    const newPage = Math.max(1, Math.min(page, this.totalPages));
    if (newPage === this.currentPage) return;
    this.currentPage = newPage;
    this.loadClientes();
  }

  nextPage(): void {
    if (this.currentPage >= this.totalPages) return;
    this.currentPage++;
    this.loadClientes();
  }

  prevPage(): void {
    if (this.currentPage <= 1) return;
    this.currentPage--;
    this.loadClientes();
  }

  setPageSize(size: number | string): void {
    const newSize = typeof size === 'string' ? parseInt(size, 10) : size;
    if (newSize === this.pageSize) return;
    this.pageSize = newSize;
    this.currentPage = 1;
    this.loadClientes();
  }
}
