
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './verify-email.html',
  styleUrl: './verify-email.css'
})
export class VerifyEmail {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  email = '';
  code = '';

  loading = signal(false);
  error = signal('');
  success = signal('');
  resending = signal(false);

  constructor() {
    this.email = this.route.snapshot.queryParamMap.get('email') ?? '';
  }

  verify(): void {
    this.error.set('');
    this.success.set('');

    if (!this.email || !this.code) {
      this.error.set('შეავსე ორივე ველი!');
      return;
    }

    this.loading.set(true);

    this.authService.verifyEmail(this.email, this.code).subscribe({
      next: () => {
        this.loading.set(false);
        this.success.set('ელფოსტა წარმატებით დადასტურდა!');
        this.router.navigate(['/']);
      },
      error: (err) => {
        console.error('Verification error:', err);
        this.loading.set(false);
        this.error.set(
          err.error?.detail || 'კოდის დადასტურება ვერ მოხერხდა!'
        );
      }
    });
  }

  resendCode(): void {
    this.error.set(''); this.success.set('');
    const email = this.email.trim().toLowerCase();
    if (!email) { this.error.set('ჯერ შეიყვანე ელფოსტის მისამართი.'); return; }
    this.resending.set(true);
    this.authService.resendEmailVerification(email).subscribe({
      next: () => { this.resending.set(false); this.success.set('დადასტურების ახალი კოდი ელფოსტაზე გამოიგზავნა.'); },
      error: err => { this.resending.set(false); this.error.set(err.error?.detail || err.error?.message || 'კოდის ხელახლა გაგზავნა ვერ მოხერხდა.'); }
    });
  }
}
