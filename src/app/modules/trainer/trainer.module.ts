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
import { OrigenClienteModalComponent } from './clientes/origen-cliente-modal/origen-cliente-modal.component';
import { DatosClienteModalComponent } from './clientes/datos-cliente-modal/datos-cliente-modal.component';
import { AgendaComponent } from './agenda/agenda.component';
import { DocumentosComponent } from './documentos/documentos.component';

@NgModule({
  declarations: [
    HomeComponent,
    ClientesComponent,
    ProfileCardComponent,
    MedidasModalComponent,
    OrigenClienteModalComponent,
    DatosClienteModalComponent,
    AgendaComponent,
    DocumentosComponent,
  ],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, HttpClientModule, MatIconModule, MatSnackBarModule, TrainerRoutingModule],
})
export class TrainerModule {}
