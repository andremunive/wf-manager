/**
 * Respuesta exitosa del inicio de sesión (Supabase Auth).
 */
export interface AuthSessionResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  expires_at: number;
  refresh_token: string;
  user: AuthUser;
}

export interface AuthUser {
  id: string;
  aud: string;
  role: string;
  email: string;
  email_confirmed_at: string | null;
  phone: string;
  confirmed_at: string | null;
  last_sign_in_at: string | null;
  app_metadata: AppMetadata;
  user_metadata: UserMetadata;
  identities: AuthIdentity[];
  created_at: string;
  updated_at: string;
  is_anonymous: boolean;
  weak_password?: Record<string, unknown> | null;
}

export interface AppMetadata {
  provider?: string;
  providers?: string[];
}

export interface UserMetadata {
  email_verified?: boolean;
  [key: string]: unknown;
}

export interface AuthIdentity {
  id: string;
  user_id: string;
  identity_data?: Record<string, unknown>;
  provider: string;
  last_sign_in_at?: string;
  created_at: string;
  updated_at: string;
}
