import { Component } from '@angular/core';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent {
  // Placeholder: luego vendrán de endpoints
  stats = {
    clientes6: '0',
    clientes6Change: '0',
    clientes3: '0',
    clientes3Change: '0',
    clientesNuevos: '0',
    clientesNuevosChange: '0',
    bonos: '0',
    bonosChange: '0',
  };

  chartYLabels = ['0', '2K', '4K', '6K', '8K', '10K'];
  chartMonths = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun'];

  // Valores relativos para la altura de las barras (porcentaje del máximo)
  chartData = [
    { value: 70, highlight: false },
    { value: 50, highlight: false },
    { value: 85, highlight: true },
    { value: 45, highlight: false },
    { value: 80, highlight: false },
    { value: 25, highlight: false },
  ];

  placeholderNotes: { text: string; date: string }[] = [];
}
