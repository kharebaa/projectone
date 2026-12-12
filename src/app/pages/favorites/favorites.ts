import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Product } from '../../models/product.model';
import { FavoritesService } from '../../core/services/favorites';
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
  private auth = inject(AuthService);
  private router = inject(Router);
  products = this.favoritesService.favorites;
  loading = signal(true);
  error = signal('');
  removingIds = signal<number[]>([]);

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/favorites' } });
      return;
    }
    this.favoritesService.load().subscribe({
      next: () => this.loading.set(false),
      error: err => { this.loading.set(false); this.error.set(err.error?.detail || 'რჩეულების ჩატვირთვა ვერ მოხერხდა.'); }
    });
  }

  remove(productId: number): void {
    this.error.set('');
    this.removingIds.update(ids => [...ids, productId]);
    this.favoritesService.remove(productId).subscribe({
      next: () => this.removingIds.update(ids => ids.filter(id => id !== productId)),
      error: err => {
        this.error.set(err.error?.detail || err.error?.message || 'რჩეულებიდან წაშლა ვერ მოხერხდა.');
        this.removingIds.update(ids => ids.filter(id => id !== productId));
      }
    });
  }
}
