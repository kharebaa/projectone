import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-settings', standalone: true, imports: [FormsModule, RouterLink],
  templateUrl: './settings.html', styleUrl: './settings.css'
})
export class Settings implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  changingPassword = signal(false);
  deleting = signal(false);
  error = signal('');
  success = signal('');
  firstName = '';
  lastName = '';
  email = '';
  get initials(): string { return `${this.firstName[0] ?? ''}${this.lastName[0] ?? ''}`.toUpperCase() || 'U'; }
  get displayName(): string { return `${this.firstName} ${this.lastName}`.trim() || 'მომხმარებელი'; }

  ngOnInit(): void {
    this.auth.getProfile().subscribe({
      next: profile => { this.firstName = profile.firstName ?? ''; this.lastName = profile.lastName ?? ''; this.email = profile.email ?? ''; },
      error: () => undefined
    });
  }

  changePassword(): void {
    this.error.set(''); this.success.set('');
    if (!this.currentPassword || this.newPassword.length < 8) {
      this.error.set('მიუთითე მიმდინარე პაროლი და ახალი პაროლი მინიმუმ 8 სიმბოლოთი.'); return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.error.set('ახალი პაროლები ერთმანეთს არ ემთხვევა.'); return;
    }
    this.changingPassword.set(true);
    this.auth.changePassword(this.currentPassword, this.newPassword).subscribe({
      next: () => {
        this.changingPassword.set(false); this.currentPassword = ''; this.newPassword = ''; this.confirmPassword = '';
        this.success.set('პაროლი წარმატებით შეიცვალა.');
      },
      error: err => { this.changingPassword.set(false); this.error.set(err.error?.detail || err.error?.message || 'პაროლის შეცვლა ვერ მოხერხდა.'); }
    });
  }

  deleteAccount(): void {
    this.error.set(''); this.success.set('');
    if (!window.confirm('ნამდვილად გსურს ანგარიშის წაშლა? ეს მოქმედება ვერ გაუქმდება.')) return;
    this.deleting.set(true);
    this.auth.deleteProfile().subscribe({
      next: () => { this.auth.logout(); this.router.navigate(['/']); },
      error: err => { this.deleting.set(false); this.error.set(err.error?.detail || err.error?.message || 'ანგარიშის წაშლა ვერ მოხერხდა.'); }
    });
  }

  logout(): void { this.auth.logout(); this.router.navigate(['/']); }
}
