import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin, Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs/operators';
import {
  ClientesService,
  ListClientsFilters,
} from '../../../core/services/clientes/clientes.service';
import { PagosService } from '../../../core/services/pagos.service';
import { Client } from '../../../core/interfaces/client.interface';
import { LoaderService } from '../../../core/services/loader.service';
import type {
  MedidasCorporalesPayload,
  PorcentajeGrasaPayload,
} from '../../../core/interfaces/client.interface';
import { OrigenClienteFormValue } from './origen-cliente-modal/origen-cliente-modal.component';
import {
  ClienteParaEditar,
  DatosClienteFormValue,
} from './datos-cliente-modal/datos-cliente-modal.component';
import { EstadoCliente, ESTADOS_CLIENTE } from '../../../core/enums/estado-cliente.enum';

export type GeneroCliente = 'masculino' | 'femenino';

export interface ClienteRow {
  client_id: string;
  genero: GeneroCliente;
  nombre: string;
  fechaNacimiento: string;
  plan: string;
  fechaVencimiento: string;
  estado: EstadoCliente;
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
  /** Opciones de filtro por estado (null = Todos) */
  readonly estadoOptions: (EstadoCliente | null)[] = [null, ...ESTADOS_CLIENTE];

  planOpen = false;
  estadoOpen = false;
  fechaPagoOpen = false;
  trainerOpen = false;

  selectedPlan: string | null = null;
  selectedEstado: EstadoCliente | null = null;
  fechaDesde = '';
  fechaHasta = '';
  searchTerm = '';
  /** Filtro por entrenador (solo visible en admin) */
  selectedTrainerId: string | null = null;
  selectedTrainerName: string | null = null;
  trainers: { id: string; full_name: string }[] = [];
  loadingTrainers = false;

  actionsMenuOpenIndex: number | null = null;
  /** En admin se incluye la opción Pago */
  get actionsMenuOptions(): string[] {
    return this.router.url.startsWith('/admin')
      ? ['Editar', 'Medidas', 'Pago']
      : ['Editar', 'Medidas'];
  }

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
  /** Skeleton de la sección métricas (activos, pendientes, retirados) */
  readonly skeletonMetricItems = [1, 2, 3];

  private searchSubject = new Subject<string>();
  private searchSubscription?: Subscription;

  constructor(
    private clientesService: ClientesService,
    private pagosService: PagosService,
    private snackBar: MatSnackBar,
    private loader: LoaderService,
    private router: Router,
  ) {}

  /** En el perfil admin no se muestra la opción de agregar cliente */
  get canAddClient(): boolean {
    return !this.router.url.startsWith('/admin');
  }

  /** Filtro por entrenador solo en la vista admin */
  get canShowTrainerFilter(): boolean {
    return this.router.url.startsWith('/admin');
  }

  /** True si hay al menos un filtro aplicado (búsqueda, plan, estado, fechas, entrenador) */
  get hasActiveFilters(): boolean {
    return (
      !!this.searchTerm?.trim() ||
      this.selectedPlan != null ||
      this.selectedEstado != null ||
      !!this.fechaDesde ||
      !!this.fechaHasta ||
      this.selectedTrainerId != null
    );
  }

  clearAllFilters(): void {
    this.searchTerm = '';
    this.selectedPlan = null;
    this.selectedEstado = null;
    this.fechaDesde = '';
    this.fechaHasta = '';
    this.selectedTrainerId = null;
    this.selectedTrainerName = null;
    this.currentPage = 1;
    this.closeAllDropdowns();
    this.loadClientes();
  }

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
    if (this.selectedTrainerId) f.trainer_id = this.selectedTrainerId;
    return f;
  }

  loadClientes(): void {
    this.loadingClientes = true;
    forkJoin({
      list: this.clientesService.getList(
        this.currentPage,
        this.pageSize,
        this.getFilters(),
      ),
      percentages: this.clientesService.getClientStatusPercentages(),
    })
      .pipe(
        finalize(() => {
          this.loadingClientes = false;
        }),
      )
      .subscribe({
        next: ({ list: response, percentages }) => {
          this.clientes = response.data.map((c) => this.mapClientToRow(c));
          this.totalItems = response.total;
          this.totalPages = response.total_pages;
          this.metrics = {
            activos: {
              count: percentages.activos.count,
              percent: percentages.activos.percent,
            },
            pendientes: {
              count: percentages.por_vencer.count,
              percent: percentages.por_vencer.percent,
            },
            retirados: {
              count: percentages.vencidos.count,
              percent: percentages.vencidos.percent,
            },
          };
        },
        error: (err: unknown) => {
          console.error(
            'loadClientes error:',
            err != null ? err : 'Error desconocido',
          );
        },
      });
  }

  private mapClientToRow(c: Client): ClienteRow {
    const genero: GeneroCliente =
      c.genero?.toLowerCase() === 'femenino' ? 'femenino' : 'masculino';
    const estado = this.parseEstadoCliente(c.estado);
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
      this.trainerOpen = false;
    }
  }

  toggleEstado(event: Event): void {
    event.stopPropagation();
    this.estadoOpen = !this.estadoOpen;
    if (this.estadoOpen) {
      this.planOpen = false;
      this.fechaPagoOpen = false;
      this.trainerOpen = false;
    }
  }

  toggleFechaPago(event: Event): void {
    event.stopPropagation();
    this.fechaPagoOpen = !this.fechaPagoOpen;
    if (this.fechaPagoOpen) {
      this.planOpen = false;
      this.estadoOpen = false;
      this.trainerOpen = false;
    }
  }

  toggleTrainer(event: Event): void {
    event.stopPropagation();
    this.trainerOpen = !this.trainerOpen;
    if (this.trainerOpen) {
      this.planOpen = false;
      this.estadoOpen = false;
      this.fechaPagoOpen = false;
      if (this.trainers.length === 0 && !this.loadingTrainers) {
        this.loadTrainers();
      }
    }
  }

  loadTrainers(): void {
    this.loadingTrainers = true;
    this.clientesService.getTrainers().subscribe({
      next: (data) => {
        this.trainers = data ?? [];
        this.loadingTrainers = false;
      },
      error: () => {
        this.loadingTrainers = false;
        this.trainers = [];
        this.snackBar.open('Error al cargar entrenadores', '', {
          duration: 4000,
          verticalPosition: 'top',
          horizontalPosition: 'center',
        });
      },
    });
  }

  selectTrainer(id: string | null, name: string | null): void {
    this.selectedTrainerId = id;
    this.selectedTrainerName = name;
    this.trainerOpen = false;
    this.currentPage = 1;
    this.loadClientes();
  }

  closeAllDropdowns(): void {
    this.planOpen = false;
    this.estadoOpen = false;
    this.fechaPagoOpen = false;
    this.trainerOpen = false;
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
      this.trainerOpen = false;
    }
  }

  onActionClick(option: string, rowIndex: number): void {
    if (option === 'Medidas') {
      const cliente = this.clientes[rowIndex];
      this.actionsMenuOpenIndex = null;
      if (cliente) this.openMedidasModal(cliente);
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
    if (option === 'Pago') {
      const cliente = this.clientes[rowIndex];
      this.actionsMenuOpenIndex = null;
      if (cliente) this.openPagoModal(cliente);
    }
  }

  pagoModalOpen = false;
  clienteParaPago: ClienteRow | null = null;

  reportePagoModalOpen = false;
  reportePagoMode: 'pendiente' | 'abono' = 'pendiente';

  registrarPagoModalOpen = false;

  openPagoModal(cliente: ClienteRow): void {
    this.clienteParaPago = cliente;
    this.pagoModalOpen = true;
  }

  closePagoModal(): void {
    this.pagoModalOpen = false;
    this.clienteParaPago = null;
  }

  onMarcarPendienteClick(): void {
    this.pagoModalOpen = false;
    this.reportePagoMode = 'pendiente';
    this.reportePagoModalOpen = true;
  }

  onRegistrarAbonoClick(): void {
    this.pagoModalOpen = false;
    this.reportePagoMode = 'abono';
    this.reportePagoModalOpen = true;
  }

  onRegistrarPagoClick(): void {
    this.pagoModalOpen = false;
    this.registrarPagoModalOpen = true;
  }

  closeRegistrarPagoModal(): void {
    this.registrarPagoModalOpen = false;
    this.clienteParaPago = null;
  }

  onRegistrarPagoRegistered(): void {
    this.snackBar.open('Pago registrado correctamente.', '', {
      duration: 4000,
      verticalPosition: 'top',
      horizontalPosition: 'center',
      panelClass: ['snackbar-success'],
    });
    this.loadClientes();
    this.closeRegistrarPagoModal();
  }

  closeReportePagoModal(): void {
    this.reportePagoModalOpen = false;
    this.clienteParaPago = null;
  }

  onReportePagoRegistrar(payload: {
    fecha?: string;
    valor?: number;
    metodoPago?: 'transferencia' | 'efectivo';
    paymentId?: string;
  }): void {
    const cliente = this.clienteParaPago;
    if (!cliente) {
      this.closeReportePagoModal();
      return;
    }
    if (this.reportePagoMode === 'pendiente' && payload.fecha) {
      this.pagosService
        .reportarPendiente(cliente.client_id, payload.fecha)
        .subscribe({
          next: () => {
            this.snackBar.open(
              'El usuario ha sido marcado como pendiente de forma exitosa.',
              '',
              {
                duration: 4000,
                verticalPosition: 'top',
                horizontalPosition: 'center',
                panelClass: ['snackbar-success'],
              },
            );
            this.loadClientes();
            this.closeReportePagoModal();
          },
          error: (err) => {
            console.error('create-payment error:', err);
            const raw = err?.error;
            const msg =
              typeof raw === 'string'
                ? raw
                : ((raw && (raw['message'] ?? raw['error'])) ??
                  err?.message ??
                  '');
            const msgStr = String(msg ?? '');
            const isNewClientError =
              msgStr.includes('initial payment') ||
              msgStr.includes('create-initial-payment') ||
              msgStr.includes('New client');
            if (isNewClientError) {
              this.snackBar.open(
                'No puedes reportar como pendiente a un usuario nuevo. Debe completarse el pago inicial primero.',
                '',
                {
                  duration: 6000,
                  verticalPosition: 'top',
                  horizontalPosition: 'center',
                  panelClass: ['login-error-snackbar'],
                },
              );
            }
            this.closeReportePagoModal();
          },
        });
    } else if (
      this.reportePagoMode === 'abono' &&
      payload.metodoPago != null &&
      payload.valor != null
    ) {
      if (payload.paymentId) {
        this.pagosService
          .addPaymentAbono(payload.paymentId, payload.valor, payload.metodoPago)
          .subscribe({
            next: () => {
              this.snackBar.open('Abono registrado correctamente.', '', {
                duration: 4000,
                verticalPosition: 'top',
                horizontalPosition: 'center',
                panelClass: ['snackbar-success'],
              });
              this.loadClientes();
              this.closeReportePagoModal();
            },
            error: (err) => {
              console.error('add-payment-abono error:', err);
              const raw = err?.error;
              const msg =
                typeof raw === 'string'
                  ? raw
                  : ((raw && (raw['message'] ?? raw['error'])) ??
                    err?.message ??
                    '');
              this.snackBar.open(msg || 'Error al registrar el abono.', '', {
                duration: 5000,
                verticalPosition: 'top',
                horizontalPosition: 'center',
              });
              this.closeReportePagoModal();
            },
          });
      } else if (payload.fecha) {
        this.pagosService
          .createPartialPayment(
            cliente.client_id,
            payload.fecha,
            payload.valor,
            payload.metodoPago,
          )
          .subscribe({
            next: () => {
              this.snackBar.open('Abono registrado correctamente.', '', {
                duration: 4000,
                verticalPosition: 'top',
                horizontalPosition: 'center',
                panelClass: ['snackbar-success'],
              });
              this.loadClientes();
              this.closeReportePagoModal();
            },
            error: (err) => {
              console.error('create-abono-direct error:', err);
              const raw = err?.error;
              const msg =
                typeof raw === 'string'
                  ? raw
                  : ((raw && (raw['message'] ?? raw['error'])) ??
                    err?.message ??
                    '');
              const msgStr = String(msg ?? '');
              const isNewClientError =
                msgStr.includes('initial payment') ||
                msgStr.includes('create-initial-payment') ||
                msgStr.includes('New client');
              if (isNewClientError) {
                this.snackBar.open(
                  'No puedes reportar como pendiente a un usuario nuevo. Debe completarse el pago inicial primero.',
                  '',
                  {
                    duration: 6000,
                    verticalPosition: 'top',
                    horizontalPosition: 'center',
                    panelClass: ['login-error-snackbar'],
                  },
                );
              } else {
                this.snackBar.open(
                  msgStr || err?.message || 'Error al registrar el abono.',
                  '',
                  {
                    duration: 5000,
                    verticalPosition: 'top',
                    horizontalPosition: 'center',
                  },
                );
              }
              this.closeReportePagoModal();
            },
          });
      } else {
        this.closeReportePagoModal();
      }
    } else {
      this.closeReportePagoModal();
    }
  }

  onPagoFromCard(cliente: ClienteRow): void {
    this.openPagoModal(cliente);
  }

  openEditarModal(cliente: ClienteRow): void {
    this.clienteParaEditar = {
      client_id: cliente.client_id,
      nombre: cliente.nombre,
      genero: cliente.genero,
      fecha_nacimiento: cliente.fechaNacimiento,
      whatsapp: cliente.whatsapp ?? '',
      email: cliente.email ?? '',
      barrio: cliente.barrio ?? '',
    };
    this.datosClienteModalOpen = true;
  }

  openMedidasModal(cliente: ClienteRow): void {
    const missing: string[] = [];
    if (!(cliente.fechaNacimiento ?? '').trim())
      missing.push('Fecha de nacimiento');
    if (!(cliente.email ?? '').trim()) missing.push('Email');
    if (!(cliente.genero ?? '').trim()) missing.push('Género');
    if (missing.length > 0) {
      this.snackBar.open(
        `Faltan los siguientes datos para registrar medidas: ${missing.join(', ')}. Complétalos en Editar.`,
        '',
        {
          duration: 6000,
          verticalPosition: 'top',
          horizontalPosition: 'center',
          panelClass: ['login-error-snackbar'],
        },
      );
      return;
    }
    this.clienteParaMedidas = cliente;
    this.medidasModalOpen = true;
  }

  /** Cliente seleccionado para el flujo de medidas (client_id, fecha nacimiento, género para cálculos y payloads) */
  clienteParaMedidas: ClienteRow | null = null;

  /** Para reabrir el modal de medidas con una opción ya seleccionada (ej. 'historial' al volver desde historial) */
  medidasModalOpenWithOption: 'comparar' | 'historial' | 'registrar' | null =
    null;

  closeMedidasModal(): void {
    this.medidasModalOpen = false;
    this.medidasModalOpenWithOption = null;
    this.clienteParaMedidas = null;
  }

  registroMedidasModalOpen = false;
  registroMedidasTipo: 'corporales' | 'grasa' | 'ambos' | null = null;

  onRegistrarMedidas(tipo: 'corporales' | 'grasa' | 'ambos'): void {
    this.medidasModalOpen = false;
    this.registroMedidasTipo = tipo;
    this.registroMedidasModalOpen = true;
  }

  historialModalOpen = false;
  historialTipo: 'corporales' | 'grasa' = 'corporales';

  onVerHistorial(tipo: 'corporales' | 'grasa'): void {
    this.medidasModalOpen = false;
    this.historialTipo = tipo;
    this.historialModalOpen = true;
  }

  closeHistorialModal(): void {
    this.historialModalOpen = false;
  }

  onBackToMenuFromHistorial(): void {
    this.historialModalOpen = false;
    this.medidasModalOpenWithOption = 'historial';
    this.medidasModalOpen = true;
  }

  compararModalOpen = false;
  compararTipo: 'corporales' | 'grasa' = 'corporales';

  onCompararMedidas(tipo: 'corporales' | 'grasa'): void {
    this.medidasModalOpen = false;
    this.compararTipo = tipo;
    this.compararModalOpen = true;
  }

  closeCompararModal(): void {
    this.compararModalOpen = false;
  }

  onBackToMenuFromComparar(): void {
    this.compararModalOpen = false;
    this.medidasModalOpenWithOption = 'comparar';
    this.medidasModalOpen = true;
  }

  /** Comparar: recibe las dos medidas seleccionadas; el flujo de comparación se implementará después */
  onComparar(_pair: [unknown, unknown]): void {
    // TODO: mostrar vista de comparación
  }

  closeRegistroMedidasModal(): void {
    this.registroMedidasModalOpen = false;
    this.registroMedidasTipo = null;
    this.clienteParaMedidas = null;
  }

  onMedidasCorporalesGuardadas(payload: MedidasCorporalesPayload): void {
    this.loader.show();
    this.clientesService.saveMedidasCorporales(payload).subscribe({
      next: () => {
        this.loader.hide();
        this.snackBar.open('Medidas corporales guardadas correctamente', '', {
          duration: 4000,
          verticalPosition: 'top',
          horizontalPosition: 'center',
          panelClass: ['snackbar-success'],
        });
        this.closeRegistroMedidasModal();
      },
      error: (err: unknown) => {
        this.loader.hide();
        const message =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message: string }).message)
            : 'Error al guardar las medidas';
        this.snackBar.open(message, '', {
          duration: 4000,
          verticalPosition: 'top',
          horizontalPosition: 'center',
        });
      },
    });
  }

  onPorcentajeGrasaGuardado(payload: PorcentajeGrasaPayload): void {
    this.loader.show();
    this.clientesService.savePorcentajeGrasa(payload).subscribe({
      next: () => {
        this.loader.hide();
        this.snackBar.open('Porcentaje de grasa guardado correctamente', '', {
          duration: 4000,
          verticalPosition: 'top',
          horizontalPosition: 'center',
          panelClass: ['snackbar-success'],
        });
        this.closeRegistroMedidasModal();
      },
      error: (err: unknown) => {
        this.loader.hide();
        const message =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message: string }).message)
            : 'Error al guardar el porcentaje de grasa';
        this.snackBar.open(message, '', {
          duration: 4000,
          verticalPosition: 'top',
          horizontalPosition: 'center',
        });
      },
    });
  }

  onMedidasAmbosGuardadas(payload: {
    corporales: MedidasCorporalesPayload;
    grasa: PorcentajeGrasaPayload;
  }): void {
    this.loader.show();
    forkJoin({
      corporales: this.clientesService.saveMedidasCorporales(
        payload.corporales,
      ),
      grasa: this.clientesService.savePorcentajeGrasa(payload.grasa),
    })
      .pipe(finalize(() => this.loader.hide()))
      .subscribe({
        next: () => {
          this.snackBar.open(
            'Medidas corporales y porcentaje de grasa guardados correctamente',
            '',
            {
              duration: 4000,
              verticalPosition: 'top',
              horizontalPosition: 'center',
              panelClass: ['snackbar-success'],
            },
          );
          this.closeRegistroMedidasModal();
        },
        error: (err: unknown) => {
          const message =
            err && typeof err === 'object' && 'message' in err
              ? String((err as { message: string }).message)
              : 'Error al guardar las medidas';
          this.snackBar.open(message, '', {
            duration: 4000,
            verticalPosition: 'top',
            horizontalPosition: 'center',
          });
        },
      });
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

  selectEstado(opt: EstadoCliente | null): void {
    this.selectedEstado = opt;
    this.estadoOpen = false;
    this.currentPage = 1;
    this.loadClientes();
  }

  /** Convierte el string de estado de la API a EstadoCliente; si no es válido, devuelve Activo. */
  private parseEstadoCliente(estado: string): EstadoCliente {
    if (ESTADOS_CLIENTE.includes(estado as EstadoCliente)) {
      return estado as EstadoCliente;
    }
    return EstadoCliente.Activo;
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

  /** Activos = activos, Pendientes = por_vencer, Retirados = vencidos (API client-status-percentages) */
  metrics = {
    activos: { count: 0, percent: 0 },
    pendientes: { count: 0, percent: 0 },
    retirados: { count: 0, percent: 0 },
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
