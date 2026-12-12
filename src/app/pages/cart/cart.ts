import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/services/cart';

@Component({
  imports: [RouterLink],
  selector: 'app-cart',
  styleUrl: './cart.css',
  templateUrl: './cart.html',
})
export class Cart implements OnInit {
  cart = inject(CartService);
  loading = signal(true);
  error = signal('');
  busyIds = signal<number[]>([]);

  ngOnInit(): void { this.refresh(); }
  refresh(): void {
    this.loading.set(true); this.error.set('');
    this.cart.loadCart().subscribe({ next: () => this.loading.set(false), error: err => { this.loading.set(false); this.error.set(err.error?.detail || 'კალათის ჩატვირთვა ვერ მოხერხდა.'); } });
  }
  change(itemId: number, quantity: number): void {
    const item = this.cart.cartItems().find(i => i.id === itemId);
    if (!item) return;
    if (quantity < 1) { this.remove(item.product.id); return; }
    this.busyIds.update(ids => [...ids, itemId]);
    this.cart.updateQuantity(itemId, quantity).subscribe({ next: () => this.done(itemId), error: err => { this.error.set(err.error?.detail || err.error?.message || 'რაოდენობის განახლება ვერ მოხერხდა.'); this.done(itemId); } });
  }
  remove(productId: number): void {
    const item = this.cart.cartItems().find(i => i.product.id === productId);
    if (!item) return;
    this.busyIds.update(ids => [...ids, item.id]);
    const idConflictsWithAnotherProduct = this.cart.cartItems().some(other => other.id !== item.id && other.product.id === item.id);
    const fallbackItemId = !idConflictsWithAnotherProduct ? item.id : undefined;
    this.cart.removeFromCart(productId, fallbackItemId).subscribe({ next: () => this.done(item.id), error: err => { this.error.set(err.error?.detail || err.error?.message || 'პროდუქტის წაშლა ვერ მოხერხდა.'); this.done(item.id); } });
  }
  private done(id: number): void { this.busyIds.update(ids => ids.filter(value => value !== id)); }
}
