import { Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../../core/services/auth.service';
import { LoaderService } from '../../../core/services/loader.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent {
  form: FormGroup;
  hidePassword = true;
  loading = false;

  showDomainDropdown = false;
  readonly emailDomains = ['gmail.com', 'hotmail.com', 'outlook.com'];

  @ViewChild('emailWrap') emailWrapRef?: ElementRef<HTMLElement>;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private loaderService: LoaderService,
    private snackBar: MatSnackBar,
  ) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const wrap = this.emailWrapRef?.nativeElement;
    if (wrap && !wrap.contains(event.target as Node)) {
      this.showDomainDropdown = false;
    }
  }

  onEmailInput(): void {
    this.updateDomainDropdownVisibility();
  }

  onEmailFocus(): void {
    this.updateDomainDropdownVisibility();
  }

  private updateDomainDropdownVisibility(): void {
    const value = (this.form.get('email')?.value ?? '') as string;
    if (!value.includes('@')) {
      this.showDomainDropdown = false;
      return;
    }
    const afterAt = value.split('@')[1] ?? '';
    const hasCompleteDomain = this.emailDomains.some(
      (d) => afterAt === d || afterAt.startsWith(d + '.'),
    );
    this.showDomainDropdown = !hasCompleteDomain;
  }

  selectDomain(domain: string): void {
    const value = this.form.get('email')?.value ?? '';
    const beforeAt = value.includes('@') ? value.split('@')[0] : value || '';
    const newEmail = beforeAt + '@' + domain;
    this.form.get('email')?.setValue(newEmail);
    this.form.get('email')?.markAsTouched();
    this.showDomainDropdown = false;
  }

  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loaderService.show();
    this.loading = true;
    try {
      const { email, password } = this.form.getRawValue();
      const { data, error } = await this.authService.signInWithPassword(
        email,
        password,
      );

      if (error) {
        const message =
          error.message === 'Invalid login credentials'
            ? 'Correo o contraseña incorrectos.'
            : error.message;
        this.snackBar.open(message, '', {
          duration: 4000,
          verticalPosition: 'top',
          horizontalPosition: 'center',
          panelClass: ['login-error-snackbar'],
        });
        return;
      }

      if (!data?.session?.user?.id) {
        return;
      }

      const userId = data.session.user.id;
      const profileResult = await this.authService.getProfileByUserId(userId);

      if (profileResult.error) {
        console.error('Error al obtener perfil:', profileResult.error);
        return;
      }

      if (!profileResult.data) {
        console.error('Perfil no encontrado o nulo:', profileResult);
        return;
      }

      this.authService.redirectByRole(profileResult.data.role);
    } finally {
      this.loaderService.hide();
      this.loading = false;
    }
  }
}
