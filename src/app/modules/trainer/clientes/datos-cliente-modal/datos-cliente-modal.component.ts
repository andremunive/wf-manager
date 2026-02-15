import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ClientesService, OrigenPayload, UpdateClientPayload } from '../../../../core/services/clientes/clientes.service';
import { LoaderService } from '../../../../core/services/loader.service';
import { MatSnackBar } from '@angular/material/snack-bar';

/** Valida que WhatsApp tenga solo dígitos (tras quitar espacios/símbolos) y al menos 8 */
function whatsappSoloNumerosValidator(
  control: AbstractControl,
): { [key: string]: boolean } | null {
  const soloNumeros = (control.value || '').replace(/\D/g, '');
  if (soloNumeros.length === 0) return null;
  if (soloNumeros.length < 8) return { whatsappMinLength: true };
  return null;
}

/** Valores del formulario de datos del cliente (para enviar al back junto con origen) */
export interface DatosClienteFormValue {
  nombre: string;
  genero: string;
  fecha_nacimiento: string;
  whatsapp: string;
  email: string;
  barrio: string;
}

/** Cliente para editar: datos del form + client_id */
export interface ClienteParaEditar extends DatosClienteFormValue {
  client_id: string;
}

@Component({
  selector: 'app-datos-cliente-modal',
  templateUrl: './datos-cliente-modal.component.html',
  styleUrls: ['./datos-cliente-modal.component.scss'],
})
export class DatosClienteModalComponent implements OnChanges {
  @Input() isOpen = false;
  /** Origen del cliente (paso anterior); necesario para llamar a create-client */
  @Input() origen: OrigenPayload | null = null;
  /** Si se pasa, el modal abre en modo edición con el formulario prellenado */
  @Input() clienteParaEditar: ClienteParaEditar | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() continuar = new EventEmitter<DatosClienteFormValue>();
  @Output() registered = new EventEmitter<void>();
  @Output() saved = new EventEmitter<ClienteParaEditar>();

  currentStep = 1;
  form: FormGroup;
  /** Valores iniciales al abrir en modo edición (para detectar cambios por campo) */
  private initialValues: Partial<DatosClienteFormValue> = {};

  readonly generoOpciones = [
    { value: 'masculino', label: 'Masculino' },
    { value: 'femenino', label: 'Femenino' },
  ];

  get step1Title(): string {
    return 'Datos personales';
  }

  get step2Title(): string {
    return 'Contacto y ubicación';
  }

  get title(): string {
    return this.currentStep === 1 ? this.step1Title : this.step2Title;
  }

  get isStep1Valid(): boolean {
    const g = this.form;
    return (
      g.get('nombre')?.valid === true &&
      g.get('genero')?.valid === true &&
      g.get('fecha_nacimiento')?.valid === true
    );
  }

  get isStep2Valid(): boolean {
    const g = this.form;
    return (
      g.get('whatsapp')?.valid === true &&
      g.get('email')?.valid === true &&
      g.get('barrio')?.valid === true
    );
  }

  get isEditMode(): boolean {
    return this.clienteParaEditar != null;
  }

  /** En modo edición, "Guardar" solo habilitado si hubo cambios */
  get canSaveInEditMode(): boolean {
    return this.isEditMode && this.form.dirty && this.form.valid;
  }

  /** Indica si el campo cambió respecto al valor inicial (modo edición) */
  isFieldChanged(fieldName: keyof DatosClienteFormValue): boolean {
    if (!this.isEditMode || !(fieldName in this.initialValues)) return false;
    const current = this.form.get(fieldName)?.value;
    const initial = this.initialValues[fieldName];
    const cur = current == null ? '' : String(current).trim();
    const ini = initial == null ? '' : String(initial).trim();
    return cur !== ini;
  }

  constructor(
    private fb: FormBuilder,
    private clientesService: ClientesService,
    private loaderService: LoaderService,
    private snackBar: MatSnackBar,
  ) {
    this.form = this.fb.group({
      nombre: ['', [Validators.required]],
      genero: ['', [Validators.required]],
      fecha_nacimiento: ['', [Validators.required]],
      whatsapp: ['', [Validators.required, whatsappSoloNumerosValidator]],
      email: ['', [Validators.required, Validators.email]],
      barrio: ['', [Validators.required]],
    });
  }

  nextStep(): void {
    if (this.currentStep !== 1) return;
    this.form.get('nombre')?.markAsTouched();
    this.form.get('genero')?.markAsTouched();
    this.form.get('fecha_nacimiento')?.markAsTouched();
    if (!this.isStep1Valid) return;
    this.currentStep = 2;
  }

  prevStep(): void {
    if (this.currentStep !== 2) return;
    this.currentStep = 1;
  }

  onContinuar(): void {
    if (this.currentStep !== 2) return;
    this.form.get('whatsapp')?.markAsTouched();
    this.form.get('email')?.markAsTouched();
    this.form.get('barrio')?.markAsTouched();
    if (!this.isStep2Valid || this.form.invalid) return;

    if (this.isEditMode && this.clienteParaEditar) {
      if (!this.form.dirty) return;
      const raw = this.form.getRawValue();
      const client: UpdateClientPayload['client'] = {};
      if (this.isFieldChanged('nombre')) client.name = (raw.nombre || '').trim();
      if (this.isFieldChanged('genero')) client.gender = raw.genero;
      if (this.isFieldChanged('fecha_nacimiento')) client.birthdate = raw.fecha_nacimiento;
      if (this.isFieldChanged('whatsapp')) client.whatsapp = (raw.whatsapp || '').replace(/\D/g, '');
      if (this.isFieldChanged('email')) client.email = (raw.email || '').trim();
      if (this.isFieldChanged('barrio')) client.neighborhood = (raw.barrio || '').trim();
      if (Object.keys(client).length === 0) return;
      const payload: UpdateClientPayload = {
        client_id: this.clienteParaEditar.client_id,
        client,
      };
      this.loaderService.show();
      this.clientesService.updateClient(payload).subscribe({
        next: () => {
          this.loaderService.hide();
          this.snackBar.open('Cambios guardados correctamente', '', {
            duration: 4000,
            verticalPosition: 'top',
            horizontalPosition: 'center',
            panelClass: ['snackbar-success'],
          });
          this.saved.emit(this.clienteParaEditar!);
        },
        error: (err: unknown) => {
          this.loaderService.hide();
          const message = err && typeof err === 'object' && 'message' in err ? String((err as { message: string }).message) : 'Error al guardar los cambios';
          this.snackBar.open(message, '', {
            duration: 4000,
            verticalPosition: 'top',
            horizontalPosition: 'center',
          });
        },
      });
      return;
    }

    if (!this.origen) return;
    const raw = this.form.getRawValue();
    const nombre = (raw.nombre || '').trim();
    const whatsapp = (raw.whatsapp || '').replace(/\D/g, '');
    const payload: DatosClienteFormValue = {
      nombre,
      genero: raw.genero,
      fecha_nacimiento: raw.fecha_nacimiento,
      whatsapp,
      email: (raw.email || '').trim(),
      barrio: (raw.barrio || '').trim(),
    };
    this.loaderService.show();
    this.clientesService.createClient(this.origen, payload).subscribe({
      next: () => {
        this.loaderService.hide();
        this.snackBar.open('Usuario registrado exitosamente', '', {
          duration: 4000,
          verticalPosition: 'top',
          horizontalPosition: 'center',
          panelClass: ['snackbar-success'],
        });
        this.registered.emit();
      },
      error: (err: unknown) => {
        this.loaderService.hide();
        const message = err && typeof err === 'object' && 'message' in err ? String((err as { message: string }).message) : 'Error al registrar el cliente';
        this.snackBar.open(message, '', {
          duration: 4000,
          verticalPosition: 'top',
          horizontalPosition: 'center',
        });
      },
    });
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

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']?.currentValue || changes['clienteParaEditar']?.currentValue) {
      const cliente = this.clienteParaEditar;
      if (cliente && this.isOpen) {
        this.currentStep = 1;
        this.form.patchValue({
          nombre: cliente.nombre ?? '',
          genero: cliente.genero ?? '',
          fecha_nacimiento: cliente.fecha_nacimiento ?? '',
          whatsapp: cliente.whatsapp ?? '',
          email: cliente.email ?? '',
          barrio: cliente.barrio ?? '',
        });
        this.form.markAsPristine();
        this.initialValues = { ...this.form.getRawValue() };
      } else if (this.isOpen) {
        this.currentStep = 1;
        this.initialValues = {};
        this.form.reset({
          nombre: '',
          genero: '',
          fecha_nacimiento: '',
          whatsapp: '',
          email: '',
          barrio: '',
        });
      }
    }
    if (changes['isOpen'] && !changes['isOpen'].currentValue) {
      this.initialValues = {};
    }
  }
}
