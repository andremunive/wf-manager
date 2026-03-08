import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';

import { MatIconModule } from '@angular/material/icon';
import { MatSnackBarModule } from '@angular/material/snack-bar';

import { AdminRoutingModule } from './admin-routing.module';
import { HomeComponent } from './home/home.component';
import { AgendaComponent } from './agenda/agenda.component';
import { DocumentosComponent } from './documentos/documentos.component';
import { TrainerModule } from '../trainer/trainer.module';

@NgModule({
  declarations: [
    HomeComponent,
    AgendaComponent,
    DocumentosComponent,
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    HttpClientModule,
    MatIconModule,
    MatSnackBarModule,
    TrainerModule,
    AdminRoutingModule,
  ],
})
export class AdminModule {}
