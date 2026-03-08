import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';

import { MatIconModule } from '@angular/material/icon';
import { MatSnackBarModule } from '@angular/material/snack-bar';

import { TrainerRoutingModule } from './trainer-routing.module';
import { HomeComponent } from './home/home.component';
import { ClientesComponent } from './clientes/clientes.component';
import { ProfileCardComponent } from './clientes/profile-card/profile-card.component';
import { MedidasModalComponent } from './clientes/medidas-modal/medidas-modal.component';
import { RegistroMedidasModalComponent } from './clientes/registro-medidas-modal/registro-medidas-modal.component';
import { HistorialMedidasModalComponent } from './clientes/historial-medidas-modal/historial-medidas-modal.component';
import { CompararMedidasModalComponent } from './clientes/comparar-medidas-modal/comparar-medidas-modal.component';
import { OrigenClienteModalComponent } from './clientes/origen-cliente-modal/origen-cliente-modal.component';
import { DatosClienteModalComponent } from './clientes/datos-cliente-modal/datos-cliente-modal.component';
import { PagoModalComponent } from './clientes/pago-modal/pago-modal.component';
import { ReportePagoModalComponent } from './clientes/reporte-pago-modal/reporte-pago-modal.component';
import { RegistrarPagoModalComponent } from './clientes/registrar-pago-modal/registrar-pago-modal.component';
import { AgendaComponent } from './agenda/agenda.component';
import { DocumentosComponent } from './documentos/documentos.component';

@NgModule({
  declarations: [
    HomeComponent,
    ClientesComponent,
    ProfileCardComponent,
    MedidasModalComponent,
    RegistroMedidasModalComponent,
    HistorialMedidasModalComponent,
    CompararMedidasModalComponent,
    OrigenClienteModalComponent,
    DatosClienteModalComponent,
    PagoModalComponent,
    ReportePagoModalComponent,
    RegistrarPagoModalComponent,
    AgendaComponent,
    DocumentosComponent,
  ],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, HttpClientModule, MatIconModule, MatSnackBarModule, TrainerRoutingModule],
  exports: [
    ClientesComponent,
    ProfileCardComponent,
    MedidasModalComponent,
    RegistroMedidasModalComponent,
    HistorialMedidasModalComponent,
    CompararMedidasModalComponent,
    OrigenClienteModalComponent,
    DatosClienteModalComponent,
    PagoModalComponent,
    ReportePagoModalComponent,
    RegistrarPagoModalComponent,
  ],
})
export class TrainerModule {}
