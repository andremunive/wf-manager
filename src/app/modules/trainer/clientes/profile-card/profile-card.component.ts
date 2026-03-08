import { Component, EventEmitter, Input, Output } from '@angular/core';
import { EstadoCliente } from '../../../../core/enums/estado-cliente.enum';

export type GeneroCliente = 'masculino' | 'femenino';

@Component({
  selector: 'app-profile-card',
  templateUrl: './profile-card.component.html',
  styleUrls: ['./profile-card.component.scss'],
})
export class ProfileCardComponent {
  @Input() genero: GeneroCliente = 'masculino';
  @Input() nombre = '';
  @Input() fechaNacimiento = '';
  @Input() estado: EstadoCliente = EstadoCliente.Activo;
  @Input() fechaVencimiento = '';
  @Input() plan = '';
  /** Mostrar botón Pago (solo en vista admin) */
  @Input() showPago = false;

  @Output() medidasClick = new EventEmitter<void>();
  @Output() editarClick = new EventEmitter<void>();
  @Output() pagoClick = new EventEmitter<void>();

  get avatarSrc(): string {
    return this.genero === 'femenino'
      ? 'assets/images/png/woman.png'
      : 'assets/images/png/man.png';
  }
}
