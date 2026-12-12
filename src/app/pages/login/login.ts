
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth';
import { ActivatedRoute } from '@angular/router';
import { CartService } from '../../core/services/cart';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cart = inject(CartService);

  email = '';
  password = '';

  loading = signal(false);
  error = signal('');
  success = signal('');

  login(): void {
    this.error.set('');
    this.success.set('');

    if (!this.email.trim() || !this.password) {
      this.error.set('შეავსე ორივე ველი!');
      return;
    }

    this.loading.set(true);

    this.authService.login(this.email.trim().toLowerCase(), this.password).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const productId = Number(this.route.snapshot.queryParamMap.get('addToCart'));

        if (Number.isInteger(productId) && productId > 0) {
          this.cart.addToCart(productId).subscribe({
            next: () => {
              this.loading.set(false);
              this.router.navigateByUrl(returnUrl || '/cart');
            },
            error: (err) => {
              this.loading.set(false);
              this.error.set(err.error?.detail || err.error?.message || 'შესვლა შესრულდა, მაგრამ პროდუქტის კალათაში დამატება ვერ მოხერხდა. სცადე ხელახლა.');
            }
          });
          return;
        }

        this.loading.set(false);
        this.success.set('ავტორიზაცია წარმატებულია!');
        this.router.navigateByUrl(returnUrl || '/');
      },
      error: (err) => {
        console.error('Login error:', err);
        this.loading.set(false);
        this.error.set(err.error?.detail || err.error?.message || 'ელფოსტა ან პაროლი არასწორია!');
      }
    });
  }
}
