import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/services/cart';

@Component({
  imports: [RouterLink],
  selector: 'app-checkout',
  styleUrl: './checkout.css',
  templateUrl: './checkout.html',
})
export class Checkout implements OnInit {
  cart = inject(CartService);
  loading = signal(true);
  submitting = signal(false);
  error = signal('');
  success = signal(false);

  ngOnInit(): void {
    this.cart.loadCart().subscribe({
      next: () => this.loading.set(false),
      error: err => { this.loading.set(false); this.error.set(err.error?.detail || 'კალათის ჩატვირთვა ვერ მოხერხდა.'); }
    });
  }

  placeOrder(): void {
    this.error.set('');
    if (!this.cart.cartItems().length) { this.error.set('კალათა ცარიელია.'); return; }
    this.submitting.set(true);
    this.cart.checkout().subscribe({
      next: () => { this.submitting.set(false); this.success.set(true); },
      error: err => { this.submitting.set(false); this.error.set(err.error?.detail || err.error?.message || 'შეკვეთის გაფორმება ვერ მოხერხდა.'); }
    });
  }
}
