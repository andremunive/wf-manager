import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { SupabaseService } from './supabase.service';
import { User, Session, AuthError } from '@supabase/supabase-js';
import { BehaviorSubject } from 'rxjs';
import { Profile } from '../interfaces/profile.interface';
import { UserRole } from '../enums/user-role.enum';

export { UserRole };

export interface SignInResult {
  data: { session: Session } | null;
  error: AuthError | null;
}

export interface ProfileResult {
  data: Profile | null;
  error: { message: string } | null;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly supabase = this.supabaseService.getClient();
  private sessionSubject = new BehaviorSubject<Session | null>(null);
  session$ = this.sessionSubject.asObservable();

  /**
   * Promesa que se resuelve cuando la sesión inicial (getSession) ha terminado de cargar.
   * El guard debe esperar a esto antes de comprobar isAuthenticated() para no redirigir al login en recargas.
   */
  private sessionReadyPromise: Promise<void>;

  constructor(
    private supabaseService: SupabaseService,
    private router: Router,
  ) {
    this.sessionReadyPromise = this.supabase.auth
      .getSession()
      .then((result) => {
        const session = result?.data?.session ?? null;
        this.sessionSubject.next(session);
      })
      .catch(() => {
        this.sessionSubject.next(null);
      });
    this.supabase.auth.onAuthStateChange((_event, session) => {
      this.sessionSubject.next(session ?? null);
    });
  }

  /** Espera a que la sesión inicial esté cargada (para usar en guards). */
  whenSessionReady(): Promise<void> {
    return this.sessionReadyPromise;
  }

  get currentUser(): User | null {
    return this.sessionSubject.value?.user ?? null;
  }

  get currentSession(): Session | null {
    return this.sessionSubject.value ?? null;
  }

  isAuthenticated(): boolean {
    return this.currentSession != null;
  }

  getUserRole(): UserRole | null {
    const user = this.currentUser;
    if (!user) return null;
    const role = user.user_metadata?.['role'] as string | undefined;
    if (
      role === UserRole.Admin ||
      role === UserRole.Trainer ||
      role === UserRole.Client
    ) {
      return role as UserRole;
    }
    return null;
  }

  async signInWithPassword(
    email: string,
    password: string,
  ): Promise<SignInResult> {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email,
      password,
    });
    const session = data?.session;
    return {
      data: session != null ? { session } : null,
      error,
    };
  }

  async getProfileByUserId(userId: string): Promise<ProfileResult> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (error) {
      return { data: null, error: { message: error.message } };
    }
    return { data: data as Profile, error: null };
  }

  async signOut(): Promise<void> {
    await this.supabase.auth.signOut();
    this.router.navigate(['/auth']);
  }

  redirectByRole(role?: UserRole | null): void {
    const resolvedRole = role ?? this.getUserRole();
    if (resolvedRole === UserRole.Admin) {
      this.router.navigate(['/admin/home']);
    } else if (resolvedRole === UserRole.Trainer) {
      this.router.navigate(['/trainer/home']);
    } else if (resolvedRole === UserRole.Client) {
      this.router.navigate(['/client']);
    } else {
      this.router.navigate(['/auth']);
    }
  }
}
