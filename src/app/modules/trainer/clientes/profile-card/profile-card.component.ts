import { Component, EventEmitter, Input, Output } from '@angular/core';

export type EstadoCliente = 'Activo' | 'Vencido' | 'Por vencer' | 'Vence hoy';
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
  @Input() estado: EstadoCliente = 'Activo';
  @Input() fechaVencimiento = '';
  @Input() plan = '';

  @Output() medidasClick = new EventEmitter<void>();

  get avatarSrc(): string {
    return this.genero === 'femenino'
      ? 'assets/images/png/woman.png'
      : 'assets/images/png/man.png';
  }
}
