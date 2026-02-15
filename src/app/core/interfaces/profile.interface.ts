import { UserRole } from '../enums/user-role.enum';

/**
 * Perfil del usuario en la tabla profiles (Supabase).
 */
export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  phone: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
