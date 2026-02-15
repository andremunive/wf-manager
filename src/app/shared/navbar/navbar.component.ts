import { Component } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { trigger, transition, style, animate, query, stagger } from '@angular/animations';
import { AuthService } from '../../core/services/auth.service';

export interface NavbarItem {
  label: string;
  icon: string;
  path?: string;
}

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
  animations: [
    trigger('menuCascade', [
      transition(':enter', [
        query('.navbar__dropdown-item', [
          style({ opacity: 0, transform: 'translateY(-12px)' }),
          stagger(50, [
            animate('200ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
          ])
        ], { optional: true })
      ]),
      transition(':leave', [
        query('.navbar__dropdown-item', [
          stagger(30, [
            animate('120ms ease-in', style({ opacity: 0, transform: 'translateY(-8px)' }))
          ])
        ], { optional: true })
      ])
    ])
  ]
})
export class NavbarComponent {
  menuOpen = false;
  basePath = '';

  items: NavbarItem[] = [
    { label: 'Inicio', icon: 'home', path: '/home' },
    { label: 'Clientes', icon: 'people', path: '/clientes' },
    { label: 'Agenda', icon: 'calendar_today' },
    { label: 'Documentos', icon: 'description' }
  ];

  constructor(
    private router: Router,
    private authService: AuthService
  ) {
    this.updateBasePath(this.router.url);
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(e => this.updateBasePath(e.url));
  }

  private updateBasePath(url: string): void {
    if (url.startsWith('/admin')) {
      this.basePath = '/admin';
    } else if (url.startsWith('/trainer')) {
      this.basePath = '/trainer';
    } else {
      this.basePath = '';
    }
  }

  getFullPath(item: NavbarItem): string | null {
    return item.path ? this.basePath + item.path : null;
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu(): void {
    this.menuOpen = false;
  }

  logout(): void {
    this.closeMenu();
    this.authService.signOut();
  }
}
