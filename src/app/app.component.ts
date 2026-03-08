import { Component } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  showNavbar = false;
  isAuthRoute = false;

  constructor(private router: Router) {
    this.updateLayoutByRoute(this.router.url);
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(e => this.updateLayoutByRoute(e.url));
  }

  private updateLayoutByRoute(url: string): void {
    this.showNavbar = url.startsWith('/admin') || url.startsWith('/trainer');
    this.isAuthRoute = url.startsWith('/auth');
  }
}
