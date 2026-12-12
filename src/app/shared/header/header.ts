import { Component, effect, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.css'
})
export class Header {
  auth = inject(AuthService);
  private router = inject(Router);
  userInitials = signal('U');
  userPhotoUrl = signal('');

  constructor() {
    effect(() => {
      if (!this.auth.authenticated()) {
        this.userInitials.set('U');
        this.userPhotoUrl.set('');
        return;
      }
      const profile = this.auth.userProfile();
      if (profile) {
        this.userInitials.set(`${profile.firstName?.[0] ?? ''}${profile.lastName?.[0] ?? ''}`.toUpperCase() || 'U');
        this.userPhotoUrl.set(profile.details?.pictureUrl || '');
        return;
      }
      this.auth.getProfile().subscribe({
        error: () => {
          this.userInitials.set('U');
          this.userPhotoUrl.set('');
        }
      });
    });
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }

  clearPhoto(): void { this.userPhotoUrl.set(''); }
}
