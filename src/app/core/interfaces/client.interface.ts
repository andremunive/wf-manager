/**
 * Cliente tal como lo devuelve la API list-clients (cada ítem de `data`).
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
