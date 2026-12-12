import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  private authService = inject(AuthService);
  private router = inject(Router);

  firstName = '';
  lastName = '';
  email = '';
  password = '';
  confirmPassword = '';
  loading = signal(false);
  error = signal('');

  register(): void {
    this.error.set('');
    const email = this.email.trim().toLowerCase();
    const firstName = this.firstName.trim();
    const lastName = this.lastName.trim();
    if (!firstName || !lastName || !email || !this.password || !this.confirmPassword) {
      this.error.set('გთხოვ, შეავსე ყველა ველი.');
      return;
    }
    if (firstName.length < 2 || lastName.length < 2) {
      this.error.set('სახელი და გვარი მინიმუმ 2 სიმბოლოს უნდა შეიცავდეს.');
      return;
    }
    if (this.password.length < 8) {
      this.error.set('პაროლი მინიმუმ 8 სიმბოლოს უნდა შეიცავდეს.');
      return;
    }
    if (this.password !== this.confirmPassword) {
      this.error.set('პაროლები ერთმანეთს არ ემთხვევა.');
      return;
    }

    this.loading.set(true);
    this.authService.register({ firstName, lastName, email, password: this.password }).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/verify-email'], { queryParams: { email } });
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.detail || err.error?.message || 'რეგისტრაცია ვერ შესრულდა. შეამოწმე მონაცემები და სცადე თავიდან.');
      },
    });
  }
}
