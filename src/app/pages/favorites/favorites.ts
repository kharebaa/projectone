
import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';

import { FavoritesService } from '../../core/services/favorites';
import { CartService } from '../../core/services/cart';
import { ProductCard } from '../../shared/product-card/product-card';
import { AuthService } from '../../core/services/auth';

@Component({
  standalone: true,
  imports: [RouterLink, ProductCard],
  selector: 'app-favorites',
  styleUrl: './favorites.css',
  templateUrl: './favorites.html',
})
export class Favorites implements OnInit {

  private favoritesService = inject(FavoritesService);
  private cartService = inject(CartService);
  private auth = inject(AuthService);
  private router = inject(Router);

  products = this.favoritesService.favorites;

  loading = signal(true);
  error = signal('');
  success = signal('');

  removingIds = signal<number[]>([]);
  movingIds = signal<number[]>([]);

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) {
      this.router.navigate(['/login'], {
        queryParams: { returnUrl: '/favorites' }
      });
      return;
    }

    this.favoritesService.load().subscribe({
      next: () => this.loading.set(false),
      error: err => {
        this.loading.set(false);
        this.error.set(
          err.error?.detail || 'რჩეულების ჩატვირთვა ვერ მოხერხდა.'
        );
      }
    });
  }

  // რჩეულებიდან წაშლა
  remove(productId: number): void {
    this.error.set('');
    this.success.set('');

    if (
      this.removingIds().includes(productId) ||
      this.movingIds().includes(productId)
    ) {
      return;
    }

    this.removingIds.update(ids => [...ids, productId]);

    this.favoritesService.remove(productId).subscribe({
      next: () => {
        this.removingIds.update(
          ids => ids.filter(id => id !== productId)
        );
      },
      error: err => {
        this.error.set(
          err.error?.detail ||
          err.error?.message ||
          'რჩეულებიდან წაშლა ვერ მოხერხდა.'
        );

        this.removingIds.update(
          ids => ids.filter(id => id !== productId)
        );
      }
    });
  }

  // რჩეულებიდან კალათაში გადატანა
  moveToCart(productId: number): void {
    this.error.set('');
    this.success.set('');

    if (
      this.movingIds().includes(productId) ||
      this.removingIds().includes(productId)
    ) {
      return;
    }

    this.movingIds.update(ids => [...ids, productId]);

    let addedToCart = false;

    this.cartService.addToCart(productId, 1).pipe(
      switchMap(() => {
        addedToCart = true;

        // კალათაში წარმატებით დამატების შემდეგ
        // ვშლით პროდუქტს რჩეულებიდან.
        return this.favoritesService.remove(productId);
      })
    ).subscribe({
      next: () => {
        this.success.set(
          'პროდუქტი წარმატებით დაემატა კალათაში და წაიშალა რჩეულებიდან.'
        );

        this.movingIds.update(
          ids => ids.filter(id => id !== productId)
        );
      },

      error: err => {
        if (addedToCart) {
          this.error.set(
            'პროდუქტი კალათაში დაემატა, მაგრამ რჩეულებიდან წაშლა ვერ მოხერხდა. ხელახლა დამატებამდე შეამოწმე კალათა.'
          );
        } else {
          this.error.set(
            err.error?.detail ||
            err.error?.message ||
            'პროდუქტის კალათაში დამატება ვერ მოხერხდა.'
          );
        }

        this.movingIds.update(
          ids => ids.filter(id => id !== productId)
        );
      }
    });
  }
}
