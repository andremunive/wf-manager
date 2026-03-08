/**
 * Cliente tal como lo devuelve la API list-clients (cada ítem de `data`).
 * estado: ver EstadoCliente en core/enums/estado-cliente.enum.ts
 */
export interface Client {
  client_id: string;
  nombre: string;
  fecha_nacimiento: string;
  estado: string;
  fecha_vencimiento: string | null;
  genero: string;
  plan: string;
  whatsapp: string;
  email: string;
  barrio: string;
}

/**
 * Respuesta paginada del endpoint list-clients.
 */
export interface ListClientsResponse {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
  data: Client[];
}

/** count + percent para cada categoría de client-status-percentages */
export interface ClientStatusCountPercent {
  count: number;
  percent: number;
}

/**
 * Respuesta del endpoint client-status-percentages.
 */
export interface ClientStatusPercentagesResponse {
  total: number;
  activos: ClientStatusCountPercent;
  por_vencer: ClientStatusCountPercent;
  vencidos: ClientStatusCountPercent;
}

/** Payload POST medidas corporales (tabla body_measurements) */
export interface MedidasCorporalesPayload {
  client_id: string;
  measured_at: string;
  weight: number;
  pecho: number;
  brazo_izq: number;
  brazo_der: number;
  abdomen: number;
  gluteos: number;
  muslo_izq: number;
  muslo_der: number;
  pantorrilla_izq: number;
  pantorrilla_der: number;
}

/** Payload POST porcentaje de grasa (tabla fat_measurements). Pliegues en mm; body_fat_percent es el calculado. */
export interface PorcentajeGrasaPayload {
  client_id: string;
  measured_at: string;
  weight: number;
  body_fat_percent: number;
  bicipital: number;
  tricipital: number;
  subescapular: number;
  pectoral: number;
  midaxilar: number;
  abdominal: number;
  suprailiaco: number;
  cuadricipital: number;
  peroneal: number;
}

/** Fila de body_measurements (Supabase). Para historial. */
export interface BodyMeasurementRow {
  id?: string;
  client_id: string;
  measured_at: string;
  weight: number;
  pecho: number;
  brazo_izq: number;
  brazo_der: number;
  abdomen: number;
  gluteos: number;
  muslo_izq: number;
  muslo_der: number;
  pantorrilla_izq: number;
  pantorrilla_der: number;
}

/** Fila de fat_measurements (Supabase). Para historial. */
export interface FatMeasurementRow {
  id?: string;
  client_id: string;
  measured_at: string;
  weight: number;
  body_fat_percent: number;
  bicipital: number;
  tricipital: number;
  subescapular: number;
  pectoral: number;
  midaxilar: number;
  abdominal: number;
  suprailiaco: number;
  cuadricipital: number;
  peroneal: number;
}
