
import { Component, Input, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { Product } from '../../models/product.model';
import { AuthService } from '../../core/services/auth';
import { CartService } from '../../core/services/cart';
import { FavoritesService } from '../../core/services/favorites';
import { RoundRatingPipe } from '../pipes/round-rating.pipe';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [RouterLink, RoundRatingPipe],
  templateUrl: './product-card.html',
  styleUrl: './product-card.css'
})
export class ProductCard {
  private auth = inject(AuthService);
  private cart = inject(CartService);
  private router = inject(Router);
  private favorites = inject(FavoritesService);

  @Input({ required: true }) product!: Product;

  // ღილაკების გამოჩენის კონტროლი
  @Input() showAddToCart = true;
  @Input() showFavorite = true;

  adding = signal(false);
  message = signal('');
  favoriteBusy = signal(false);

  toggleFavorite(): void {
    if (!this.auth.isAuthenticated()) {
      this.router.navigate(['/login'], {
        queryParams: { returnUrl: '/favorites' }
      });
      return;
    }

    this.favoriteBusy.set(true);

    const request = this.product.isFavorite
      ? this.favorites.remove(this.product.id)
      : this.favorites.add(this.product.id);

    request.subscribe({
      next: () => {
        this.product = {
          ...this.product,
          isFavorite: !this.product.isFavorite
        };

        this.favoriteBusy.set(false);
      },
      error: () => {
        this.favoriteBusy.set(false);
      }
    });
  }

  addToCart(): void {
    this.message.set('');

    if (!this.auth.isAuthenticated()) {
      this.router.navigate(['/login'], {
        queryParams: {
          returnUrl: '/cart',
          addToCart: this.product.id
        }
      });
      return;
    }

    this.adding.set(true);

    this.cart.addToCart(this.product.id).subscribe({
      next: () => {
        this.adding.set(false);
        this.message.set('კალათაში დაემატა');
      },
      error: err => {
        this.adding.set(false);
        this.message.set(
          err.error?.detail ||
          'კალათაში დამატება ვერ მოხერხდა.'
        );
      }
    });
  }
}
