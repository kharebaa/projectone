
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { ProductService } from '../../core/services/product';
import { CategoryService, Category } from '../../core/services/category';

import { Product } from '../../models/product.model';
import { ProductCard } from '../../shared/product-card/product-card';

@Component({
  selector: 'app-products',
  imports: [ProductCard],
  templateUrl: './products.html',
  styleUrl: './products.css'
})
export class Products implements OnInit {

  private productService = inject(ProductService);
  private categoryService = inject(CategoryService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  products = signal<Product[]>([]);
  allProducts = signal<Product[]>([]);
  filteredProducts = signal<Product[]>([]);
  categories = signal<Category[]>([]);

  searchText = signal<string>('');
  sortOption = signal<string>('default');

  selectedCategoryId = signal<number | null>(null);
  minPrice = signal<number | null>(null);
  maxPrice = signal<number | null>(null);
  minimumRating = signal<number | null>(null);
  brandSearch = signal('');
  inStockOnly = signal(false);
  brands = signal<string[]>([]);
  matchingBrandCount(): number {
    const query = this.brandSearch().trim().toLowerCase();
    return this.brands().filter(brand => brand.toLowerCase().includes(query)).length;
  }

  currentPage = signal<number>(1);
  totalPages = signal<number>(1);

  loading = signal<boolean>(true);
  error = signal<string>('');

  ngOnInit(): void {
    this.loadAllProducts();

    this.categoryService.getCategories().subscribe({
      next: (data) => {
        this.categories.set(data);
      },
      error: (err) => {
        console.error('Categories error:', err);
      }
    });

    // URL-იდან კატეგორიის ID-ის მიღება
    this.route.queryParamMap.subscribe(params => {
      const id = params.get('categoryId');

      const categoryId = id ? Number(id) : null;

      this.selectedCategoryId.set(
        categoryId !== null && !isNaN(categoryId)
          ? categoryId
          : null
      );

      this.applyFilters();
    });
  }

  // ყველა პროდუქტის ჩატვირთვა
  loadAllProducts(): void {
    this.loading.set(true);
    this.error.set('');

    this.productService.getAllProducts().subscribe({
      next: (data) => {
        console.log('ALL PRODUCTS:', data);

        this.allProducts.set(data);
        this.brands.set([...new Set(data.map(product => product.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b)));

        this.loading.set(false);
        this.applyFilters();
      },
      error: (err) => {
        console.error('Products error:', err);
        this.error.set('პროდუქტების ჩატვირთვა ვერ მოხერხდა.');
        this.loading.set(false);
      }
    });
  }

  // კატეგორიის არჩევა
  selectCategory(categoryId: number | null): void {
    this.selectedCategoryId.set(categoryId);
    this.applyFilters();
  }

  // ძიება
  onSearch(value: string): void {
    this.searchText.set(value);
    this.applyFilters();
  }

  // დალაგების არჩევა
  onSort(value: string): void {
    this.sortOption.set(value);
    this.applyFilters();
  }

  onPriceChange(edge: 'min' | 'max', value: string): void {
    const price = value === '' ? null : Number(value);
    if (edge === 'min') this.minPrice.set(price !== null && price >= 0 ? price : null);
    else this.maxPrice.set(price !== null && price >= 0 ? price : null);
    this.applyFilters();
  }

  setMinimumRating(rating: number | null): void {
    this.minimumRating.set(rating);
    this.applyFilters();
  }

  onBrandSearch(value: string): void { this.brandSearch.set(value); this.applyFilters(); }
  onStockToggle(checked: boolean): void { this.inStockOnly.set(checked); this.applyFilters(); }

  clearFilters(): void {
    this.selectedCategoryId.set(null);
    this.minPrice.set(null); this.maxPrice.set(null); this.minimumRating.set(null);
    this.brandSearch.set(''); this.inStockOnly.set(false); this.searchText.set('');
    this.router.navigate([], { relativeTo: this.route, queryParams: { categoryId: null }, queryParamsHandling: 'merge' });
    this.applyFilters();
  }

  // ფილტრაცია და დალაგება
  applyFilters(): void {
    let result = [...this.allProducts()];

    // კატეგორიის ფილტრაცია
    if (this.selectedCategoryId() !== null) {
      result = result.filter(
        product => product.category.id === this.selectedCategoryId()
      );
    }

    const minPrice = this.minPrice();
    const maxPrice = this.maxPrice();
    if (minPrice !== null) result = result.filter(product => product.price >= minPrice);
    if (maxPrice !== null) result = result.filter(product => product.price <= maxPrice);

    const rating = this.minimumRating();
    if (rating !== null) result = result.filter(product => product.rating >= rating);

    const brand = this.brandSearch().trim().toLowerCase();
    if (brand) result = result.filter(product => product.brand.toLowerCase().includes(brand));

    if (this.inStockOnly()) result = result.filter(product => product.stock > 0);

    // სახელით ძიება
    const search = this.searchText().trim().toLowerCase();

    if (search) {
      result = result.filter(
        product => product.name.toLowerCase().includes(search)
      );
    }

    // ფასისა და სახელის მიხედვით დალაგება
    const sort = this.sortOption();

    if (sort === 'lowToHigh') {
      result.sort((a, b) => a.price - b.price);
    }

    if (sort === 'highToLow') {
      result.sort((a, b) => b.price - a.price);
    }

    if (sort === 'name') {
      result.sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    }

    if (sort === 'rating') result.sort((a, b) => b.rating - a.rating);

    this.filteredProducts.set(result);

    this.currentPage.set(1);

    this.totalPages.set(
      Math.max(1, Math.ceil(result.length / 12))
    );

    this.updateProducts();
  }

  // მიმდინარე გვერდის პროდუქტები
  updateProducts(): void {
    const start = (this.currentPage() - 1) * 12;

    this.products.set(
      this.filteredProducts().slice(start, start + 12)
    );
  }

  // გვერდების გადართვა
  changePage(page: number): void {
    if (page < 1 || page > this.totalPages()) {
      return;
    }

    this.currentPage.set(page);
    this.updateProducts();
    window.scrollTo(0, 0);
  }
}
