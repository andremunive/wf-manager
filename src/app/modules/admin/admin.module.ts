import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { AdminRoutingModule } from './admin-routing.module';
import { HomeComponent } from './home/home.component';
import { ClientesComponent } from './clientes/clientes.component';
import { AgendaComponent } from './agenda/agenda.component';
import { DocumentosComponent } from './documentos/documentos.component';

@NgModule({
  declarations: [
    HomeComponent,
    ClientesComponent,
    AgendaComponent,
    DocumentosComponent,
  ],
  imports: [CommonModule, AdminRoutingModule],
})
export class AdminModule {}
