import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import {
  MedidasCorporalesPayload,
  PorcentajeGrasaPayload,
} from '../../../../core/interfaces/client.interface';

/** Valores del formulario porcentaje de grasa (uso interno) */
export interface PorcentajeGrasaFormValue {
  fecha: string;
  peso: number;
  pectoral: number;
  midaxilar: number;
  subescapular: number;
  bicipital: number;
  tricipital: number;
  suprailiaco: number;
  abdominal: number;
  cuadricipital: number;
  peroneal: number;
}

@Component({
  selector: 'app-registro-medidas-modal',
  templateUrl: './registro-medidas-modal.component.html',
  styleUrls: ['./registro-medidas-modal.component.scss'],
})
export class RegistroMedidasModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() mode: 'corporales' | 'grasa' | 'ambos' = 'corporales';
  /** Cliente seleccionado: necesario para client_id en payloads y para cálculo de % grasa (edad, género) */
  @Input() clientId: string | null = null;
  @Input() clientFechaNacimiento: string | null = null;
  @Input() clientGenero: string | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() registered = new EventEmitter<MedidasCorporalesPayload>();
  @Output() registeredGrasa = new EventEmitter<PorcentajeGrasaPayload>();
  @Output() registeredAmbos = new EventEmitter<{
    corporales: MedidasCorporalesPayload;
    grasa: PorcentajeGrasaPayload;
  }>();

  currentStep = 1;
  form: FormGroup;
  formGrasa: FormGroup;

  /** Edad en años calculada desde clientFechaNacimiento (para fórmula de % grasa) */
  get edad(): number | null {
    const fecha = this.clientFechaNacimiento?.trim();
    if (!fecha) return null;
    const birth = new Date(fecha);
    if (Number.isNaN(birth.getTime())) return null;
    const today = new Date();
    let years = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) years--;
    return years;
  }

  /** Loader 2 s en step 4 antes de mostrar el resultado */
  mostrandoLoaderPorcentaje = false;
  /** Resultado del cálculo (se setea tras el loader) */
  porcentajeGrasaCalculado: number | null = null;

  /** Porcentaje de grasa a mostrar (tras el loader) o para el payload al guardar */
  get porcentajeGrasaDisplay(): number {
    if (this.porcentajeGrasaCalculado != null) return this.porcentajeGrasaCalculado;
    return this.calcularPorcentajeGrasa();
  }

  /**
   * Porcentaje de grasa según referencia:
   * 1) sumaPliegues = suma de 9 pliegues (pectoral, midaxilar, subescapular, bicipital, tricipital, abdominal, suprailiaco, cuadricipital, peroneal) en mm.
   * 2) Densidad corporal: Hombres (gender === 'Masculino') vs Mujeres, con edad.
   * 3) % grasa = (495 / densidad) - 450 (Siri, ambos sexos).
   */
  private calcularPorcentajeGrasa(): number {
    const g = this.formGrasa;
    const pectoral = Number(g.get('pectoral')?.value) || 0;
    const midaxilar = Number(g.get('midaxilar')?.value) || 0;
    const subescapular = Number(g.get('subescapular')?.value) || 0;
    const bicipital = Number(g.get('bicipital')?.value) || 0;
    const tricipital = Number(g.get('tricipital')?.value) || 0;
    const abdominal = Number(g.get('abdominal')?.value) || 0;
    const suprailiaco = Number(g.get('suprailiaco')?.value) || 0;
    const cuadricipital = Number(g.get('cuadricipital')?.value) || 0;
    const peroneal = Number(g.get('peroneal')?.value) || 0;
    const sumaPliegues = pectoral + midaxilar + subescapular + bicipital + tricipital + abdominal + suprailiaco + cuadricipital + peroneal;
    const edad = this.edad ?? 0;
    const esMujer = (this.clientGenero ?? '').toLowerCase() === 'femenino';
    let densidad: number;
    if (esMujer) {
      densidad = 1.097 - 0.00046971 * sumaPliegues + 0.00000056 * sumaPliegues * sumaPliegues - 0.00028826 * edad;
    } else {
      densidad = 1.112 - 0.00043499 * sumaPliegues + 0.00000055 * sumaPliegues * sumaPliegues - 0.00028826 * edad;
    }
    if (densidad <= 0) return 0;
    const pct = 495 / densidad - 450;
    return Math.round(Math.max(0, Math.min(100, pct)) * 10) / 10;
  }

  /** En modo 'ambos': total 6 pasos (1 general, 2-3 corporales, 4-5 pliegues, 6 resultado) */
  get totalStepsAmbos(): number {
    return 6;
  }

  get modalTitle(): string {
    if (this.mode === 'ambos') return 'Medidas corporales y % grasa';
    return this.mode === 'corporales' ? 'Medidas corporales' : 'Porcentaje de grasa';
  }

  get step1Subtitle(): string {
    return 'General';
  }

  get step2Subtitle(): string {
    return 'Tren superior';
  }

  get step3Subtitle(): string {
    return 'Tren inferior';
  }

  get isGrasaStep1Valid(): boolean {
    const g = this.formGrasa;
    return (
      g.get('fecha')?.valid === true &&
      g.get('peso')?.valid === true
    );
  }

  get isGrasaStep2Valid(): boolean {
    const g = this.formGrasa;
    return (
      g.get('pectoral')?.valid === true &&
      g.get('midaxilar')?.valid === true &&
      g.get('subescapular')?.valid === true &&
      g.get('bicipital')?.valid === true &&
      g.get('tricipital')?.valid === true
    );
  }

  get isGrasaStep3Valid(): boolean {
    const g = this.formGrasa;
    return (
      g.get('suprailiaco')?.valid === true &&
      g.get('abdominal')?.valid === true &&
      g.get('cuadricipital')?.valid === true &&
      g.get('peroneal')?.valid === true
    );
  }

  get isStep1Valid(): boolean {
    const g = this.form;
    return (g.get('fecha')?.valid === true && g.get('peso')?.valid === true) ?? false;
  }

  get isStep2Valid(): boolean {
    const g = this.form;
    return (
      g.get('pecho')?.valid === true &&
      g.get('abdomen')?.valid === true &&
      g.get('brazo_izquierdo')?.valid === true &&
      g.get('brazo_derecho')?.valid === true
    );
  }

  get isStep3Valid(): boolean {
    const g = this.form;
    return (
      g.get('gluteos')?.valid === true &&
      g.get('muslo_izquierdo')?.valid === true &&
      g.get('muslo_derecho')?.valid === true &&
      g.get('pantorrilla_izquierda')?.valid === true &&
      g.get('pantorrilla_derecha')?.valid === true
    );
  }

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
  ) {
    this.form = this.fb.group({
      fecha: ['', [Validators.required]],
      peso: [null as number | null, [Validators.required, Validators.min(0)]],
      pecho: [null as number | null, [Validators.required, Validators.min(0)]],
      abdomen: [null as number | null, [Validators.required, Validators.min(0)]],
      brazo_izquierdo: [null as number | null, [Validators.required, Validators.min(0)]],
      brazo_derecho: [null as number | null, [Validators.required, Validators.min(0)]],
      gluteos: [null as number | null, [Validators.required, Validators.min(0)]],
      muslo_izquierdo: [null as number | null, [Validators.required, Validators.min(0)]],
      muslo_derecho: [null as number | null, [Validators.required, Validators.min(0)]],
      pantorrilla_izquierda: [null as number | null, [Validators.required, Validators.min(0)]],
      pantorrilla_derecha: [null as number | null, [Validators.required, Validators.min(0)]],
    });
    this.formGrasa = this.fb.group({
      fecha: ['', [Validators.required]],
      peso: [null as number | null, [Validators.required, Validators.min(0)]],
      pectoral: [null as number | null, [Validators.required, Validators.min(0)]],
      midaxilar: [null as number | null, [Validators.required, Validators.min(0)]],
      subescapular: [null as number | null, [Validators.required, Validators.min(0)]],
      bicipital: [null as number | null, [Validators.required, Validators.min(0)]],
      tricipital: [null as number | null, [Validators.required, Validators.min(0)]],
      suprailiaco: [null as number | null, [Validators.required, Validators.min(0)]],
      abdominal: [null as number | null, [Validators.required, Validators.min(0)]],
      cuadricipital: [null as number | null, [Validators.required, Validators.min(0)]],
      peroneal: [null as number | null, [Validators.required, Validators.min(0)]],
    });
  }

  nextStep(): void {
    if (this.mode === 'ambos') {
      this.nextStepAmbos();
      return;
    }
    if (this.mode === 'corporales') {
      if (this.currentStep === 1) {
        this.form.get('fecha')?.markAsTouched();
        this.form.get('peso')?.markAsTouched();
        if (!this.isStep1Valid) return;
        this.currentStep = 2;
      } else if (this.currentStep === 2) {
        this.form.get('pecho')?.markAsTouched();
        this.form.get('abdomen')?.markAsTouched();
        this.form.get('brazo_izquierdo')?.markAsTouched();
        this.form.get('brazo_derecho')?.markAsTouched();
        if (!this.isStep2Valid) return;
        this.currentStep = 3;
      }
    } else {
      if (this.currentStep === 1) {
        this.formGrasa.get('fecha')?.markAsTouched();
        this.formGrasa.get('peso')?.markAsTouched();
        if (!this.isGrasaStep1Valid) return;
        this.currentStep = 2;
      } else if (this.currentStep === 2) {
        this.formGrasa.get('pectoral')?.markAsTouched();
        this.formGrasa.get('midaxilar')?.markAsTouched();
        this.formGrasa.get('subescapular')?.markAsTouched();
        this.formGrasa.get('bicipital')?.markAsTouched();
        this.formGrasa.get('tricipital')?.markAsTouched();
        if (!this.isGrasaStep2Valid) return;
        this.currentStep = 3;
      } else if (this.currentStep === 3) {
        this.formGrasa.get('suprailiaco')?.markAsTouched();
        this.formGrasa.get('abdominal')?.markAsTouched();
        this.formGrasa.get('cuadricipital')?.markAsTouched();
        this.formGrasa.get('peroneal')?.markAsTouched();
        if (!this.isGrasaStep3Valid) return;
        this.porcentajeGrasaCalculado = null;
        this.mostrandoLoaderPorcentaje = true;
        this.currentStep = 4;
        setTimeout(() => {
          this.porcentajeGrasaCalculado = this.calcularPorcentajeGrasa();
          this.mostrandoLoaderPorcentaje = false;
          this.cdr.detectChanges();
        }, 2000);
      }
    }
  }

  private nextStepAmbos(): void {
    if (this.currentStep === 1) {
      this.form.get('fecha')?.markAsTouched();
      this.form.get('peso')?.markAsTouched();
      if (!this.isStep1Valid) return;
      this.currentStep = 2;
    } else if (this.currentStep === 2) {
      this.form.get('pecho')?.markAsTouched();
      this.form.get('abdomen')?.markAsTouched();
      this.form.get('brazo_izquierdo')?.markAsTouched();
      this.form.get('brazo_derecho')?.markAsTouched();
      if (!this.isStep2Valid) return;
      this.currentStep = 3;
    } else if (this.currentStep === 3) {
      this.form.get('gluteos')?.markAsTouched();
      this.form.get('muslo_izquierdo')?.markAsTouched();
      this.form.get('muslo_derecho')?.markAsTouched();
      this.form.get('pantorrilla_izquierda')?.markAsTouched();
      this.form.get('pantorrilla_derecha')?.markAsTouched();
      if (!this.isStep3Valid) return;
      this.syncFormGrasaFromForm();
      this.currentStep = 4;
    } else if (this.currentStep === 4) {
      this.formGrasa.get('pectoral')?.markAsTouched();
      this.formGrasa.get('midaxilar')?.markAsTouched();
      this.formGrasa.get('subescapular')?.markAsTouched();
      this.formGrasa.get('bicipital')?.markAsTouched();
      this.formGrasa.get('tricipital')?.markAsTouched();
      if (!this.isGrasaStep2Valid) return;
      this.currentStep = 5;
    } else if (this.currentStep === 5) {
      this.formGrasa.get('suprailiaco')?.markAsTouched();
      this.formGrasa.get('abdominal')?.markAsTouched();
      this.formGrasa.get('cuadricipital')?.markAsTouched();
      this.formGrasa.get('peroneal')?.markAsTouched();
      if (!this.isGrasaStep3Valid) return;
      this.porcentajeGrasaCalculado = null;
      this.mostrandoLoaderPorcentaje = true;
      this.currentStep = 6;
      setTimeout(() => {
        this.porcentajeGrasaCalculado = this.calcularPorcentajeGrasa();
        this.mostrandoLoaderPorcentaje = false;
        this.cdr.detectChanges();
      }, 2000);
    }
  }

  /** Copia fecha y peso del form corporales a formGrasa (para modo 'ambos') */
  private syncFormGrasaFromForm(): void {
    const fecha = this.form.get('fecha')?.value ?? '';
    const peso = this.form.get('peso')?.value ?? null;
    this.formGrasa.patchValue({ fecha, peso }, { emitEvent: false });
  }

  prevStep(): void {
    if (this.mode === 'ambos') {
      if (this.currentStep === 2) this.currentStep = 1;
      else if (this.currentStep === 3) this.currentStep = 2;
      else if (this.currentStep === 4) this.currentStep = 3;
      else if (this.currentStep === 5) this.currentStep = 4;
      else if (this.currentStep === 6) {
        this.mostrandoLoaderPorcentaje = false;
        this.porcentajeGrasaCalculado = null;
        this.currentStep = 5;
      }
      return;
    }
    if (this.mode === 'corporales') {
      if (this.currentStep === 2) this.currentStep = 1;
      else if (this.currentStep === 3) this.currentStep = 2;
    } else {
      if (this.currentStep === 2) this.currentStep = 1;
      else if (this.currentStep === 3) this.currentStep = 2;
      else if (this.currentStep === 4) {
        this.mostrandoLoaderPorcentaje = false;
        this.porcentajeGrasaCalculado = null;
        this.currentStep = 3;
      }
    }
  }

  onSubmit(): void {
    const cid = this.clientId ?? '';
    if (this.mode === 'ambos') {
      if (this.currentStep !== 6) return;
      const rawForm = this.form.getRawValue();
      const rawGrasa = this.formGrasa.getRawValue();
      const measuredAt = (rawForm.fecha ?? '') as string;
      const weight = Number(rawForm.peso) ?? 0;
      const corporales: MedidasCorporalesPayload = {
        client_id: cid,
        measured_at: measuredAt,
        weight,
        pecho: Number(rawForm.pecho) ?? 0,
        brazo_izq: Number(rawForm.brazo_izquierdo) ?? 0,
        brazo_der: Number(rawForm.brazo_derecho) ?? 0,
        abdomen: Number(rawForm.abdomen) ?? 0,
        gluteos: Number(rawForm.gluteos) ?? 0,
        muslo_izq: Number(rawForm.muslo_izquierdo) ?? 0,
        muslo_der: Number(rawForm.muslo_derecho) ?? 0,
        pantorrilla_izq: Number(rawForm.pantorrilla_izquierda) ?? 0,
        pantorrilla_der: Number(rawForm.pantorrilla_derecha) ?? 0,
      };
      const grasa: PorcentajeGrasaPayload = {
        client_id: cid,
        measured_at: measuredAt,
        weight,
        body_fat_percent: this.porcentajeGrasaDisplay,
        bicipital: Number(rawGrasa.bicipital) ?? 0,
        tricipital: Number(rawGrasa.tricipital) ?? 0,
        subescapular: Number(rawGrasa.subescapular) ?? 0,
        pectoral: Number(rawGrasa.pectoral) ?? 0,
        midaxilar: Number(rawGrasa.midaxilar) ?? 0,
        abdominal: Number(rawGrasa.abdominal) ?? 0,
        suprailiaco: Number(rawGrasa.suprailiaco) ?? 0,
        cuadricipital: Number(rawGrasa.cuadricipital) ?? 0,
        peroneal: Number(rawGrasa.peroneal) ?? 0,
      };
      this.registeredAmbos.emit({ corporales, grasa });
      return;
    }
    if (this.mode === 'corporales') {
      if (this.currentStep !== 3) return;
      this.form.markAllAsTouched();
      if (!this.isStep3Valid || this.form.invalid) return;
      const raw = this.form.getRawValue();
      const payload: MedidasCorporalesPayload = {
        client_id: cid,
        measured_at: (raw.fecha ?? '') as string,
        weight: Number(raw.peso) ?? 0,
        pecho: Number(raw.pecho) ?? 0,
        brazo_izq: Number(raw.brazo_izquierdo) ?? 0,
        brazo_der: Number(raw.brazo_derecho) ?? 0,
        abdomen: Number(raw.abdomen) ?? 0,
        gluteos: Number(raw.gluteos) ?? 0,
        muslo_izq: Number(raw.muslo_izquierdo) ?? 0,
        muslo_der: Number(raw.muslo_derecho) ?? 0,
        pantorrilla_izq: Number(raw.pantorrilla_izquierda) ?? 0,
        pantorrilla_der: Number(raw.pantorrilla_derecha) ?? 0,
      };
      this.registered.emit(payload);
      return;
    }
    if (this.currentStep !== 4) return;
    const raw = this.formGrasa.getRawValue();
    const payload: PorcentajeGrasaPayload = {
      client_id: cid,
      measured_at: (raw.fecha ?? '') as string,
      weight: Number(raw.peso) ?? 0,
      body_fat_percent: this.porcentajeGrasaDisplay,
      bicipital: Number(raw.bicipital) ?? 0,
      tricipital: Number(raw.tricipital) ?? 0,
      subescapular: Number(raw.subescapular) ?? 0,
      pectoral: Number(raw.pectoral) ?? 0,
      midaxilar: Number(raw.midaxilar) ?? 0,
      abdominal: Number(raw.abdominal) ?? 0,
      suprailiaco: Number(raw.suprailiaco) ?? 0,
      cuadricipital: Number(raw.cuadricipital) ?? 0,
      peroneal: Number(raw.peroneal) ?? 0,
    };
    this.registeredGrasa.emit(payload);
    return;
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
      this.currentStep = 1;
      this.form.reset();
      this.formGrasa.reset();
      this.mostrandoLoaderPorcentaje = false;
      this.porcentajeGrasaCalculado = null;
    }
  }
}
