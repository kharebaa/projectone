
import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { CategoryService, Category } from '../../core/services/category';
import { ProductService } from '../../core/services/product';
import { Product } from '../../models/product.model';

@Component({
  selector: 'app-home',
  imports: [RouterLink, DecimalPipe],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home implements OnInit, OnDestroy {

  private categoryService = inject(CategoryService);
  private productService = inject(ProductService);

  categories = signal<Category[]>([]);
  loading = signal<boolean>(true);
  products = signal<Product[]>([]);
  productsLoading = signal(true);
  activeProductIndex = signal(0);

  private carouselTimer?: ReturnType<typeof setInterval>;

  moveProducts(direction: -1 | 1): void {
    const count = this.products().length;
    if (count < 2) return;
    this.activeProductIndex.update(index => (index + direction + count) % count);
  }

  showProduct(index: number): void {
    this.activeProductIndex.set(index);
  }

  ngOnDestroy(): void {
    if (this.carouselTimer) clearInterval(this.carouselTimer);
  }

  ngOnInit(): void {
    this.productService.getProducts(1).subscribe({
      next: result => {
        this.products.set(result.items || []);
        this.productsLoading.set(false);
        if (result.items.length > 1) {
          this.carouselTimer = setInterval(() => this.moveProducts(1), 5000);
        }
      },
      error: err => {
        console.error('Home products error:', err);
        this.productsLoading.set(false);
      }
    });

    this.categoryService.getCategories().subscribe({
      next: (data) => {
        this.categories.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Categories error:', err);
        this.loading.set(false);
      }
    });
  }
}
