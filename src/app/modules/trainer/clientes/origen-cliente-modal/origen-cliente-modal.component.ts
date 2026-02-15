import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

export type OrigenCliente = 'redes_sociales' | 'publicidad' | 'referido' | 'otro';

/** Valores del paso "Origen del cliente" para el flujo de alta (luego se enviarán al back) */
export interface OrigenClienteFormValue {
  origen: OrigenCliente;
  referido_por?: string;
}

@Component({
  selector: 'app-origen-cliente-modal',
  templateUrl: './origen-cliente-modal.component.html',
  styleUrls: ['./origen-cliente-modal.component.scss'],
})
export class OrigenClienteModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Output() close = new EventEmitter<void>();
  @Output() continuar = new EventEmitter<OrigenClienteFormValue>();

  readonly opciones: { value: OrigenCliente; label: string }[] = [
    { value: 'redes_sociales', label: 'Redes sociales' },
    { value: 'publicidad', label: 'Publicidad' },
    { value: 'referido', label: 'Referido' },
    { value: 'otro', label: 'Otro' },
  ];

  form: FormGroup;

  get selectedOrigen(): OrigenCliente | null {
    const v = this.form.get('origen')?.value;
    return v === '' || v == null ? null : (v as OrigenCliente);
  }

  get showReferidoPor(): boolean {
    return this.selectedOrigen === 'referido';
  }

  get canContinue(): boolean {
    return this.form.valid;
  }

  constructor(private fb: FormBuilder) {
    this.form = this.fb.group({
      origen: ['', Validators.required],
      referido_por: [null as string | null],
    });
  }

  selectOrigen(value: OrigenCliente): void {
    const origenControl = this.form.get('origen');
    const referidoPorControl = this.form.get('referido_por');
    if (!origenControl || !referidoPorControl) return;

    origenControl.setValue(value);
    origenControl.markAsTouched();

    if (value === 'referido') {
      referidoPorControl.setValidators([Validators.required]);
      referidoPorControl.setValue(referidoPorControl.value ?? '');
    } else {
      referidoPorControl.clearValidators();
      referidoPorControl.setValue(null);
      referidoPorControl.updateValueAndValidity();
    }
  }

  onContinuar(): void {
    if (!this.canContinue || this.form.invalid) return;
    const raw = this.form.getRawValue();
    const payload: OrigenClienteFormValue = {
      origen: raw.origen as OrigenCliente,
    };
    if (raw.origen === 'referido' && raw.referido_por?.trim()) {
      payload.referido_por = raw.referido_por.trim();
    }
    this.continuar.emit(payload);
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
    if (changes['isOpen'] && !changes['isOpen'].currentValue) {
      this.form.reset({ origen: '', referido_por: null });
      this.form.get('referido_por')?.clearValidators();
      this.form.get('referido_por')?.updateValueAndValidity();
    }
  }
}
