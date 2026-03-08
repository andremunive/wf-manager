/**
 * Estados posibles de un cliente/usuario en la aplicación.
 */
export enum EstadoCliente {
  Activo = 'Activo',
  Pendiente = 'Pendiente',
  PorVencer = 'Por vencer',
  VenceHoy = 'Vence hoy',
  Vencido = 'Vencido',
  Inactivo = 'Inactivo',
  PagoParcial = 'Pago parcial',
}

/** Lista ordenada de todos los estados (para filtros y dropdowns). */
export const ESTADOS_CLIENTE: EstadoCliente[] = [
  EstadoCliente.Activo,
  EstadoCliente.Pendiente,
  EstadoCliente.PorVencer,
  EstadoCliente.VenceHoy,
  EstadoCliente.Vencido,
  EstadoCliente.Inactivo,
  EstadoCliente.PagoParcial,
];
