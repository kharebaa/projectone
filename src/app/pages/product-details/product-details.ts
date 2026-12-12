import { Component, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Router } from '@angular/router';

import { ProductService } from '../../core/services/product';
import { Product, ProductReview, ProductReviewsPage, ProductSpecification } from '../../models/product.model';
import { CartService } from '../../core/services/cart';
import { AuthService } from '../../core/services/auth';
import { RoundRatingPipe } from '../../shared/pipes/round-rating.pipe';

@Component({
  selector: 'app-product-details',
  standalone: true,
  imports: [RouterLink, RoundRatingPipe, DecimalPipe],
  templateUrl: './product-details.html',
  styleUrl: './product-details.css'
})
export class ProductDetails implements OnInit {

  private productService = inject(ProductService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cart = inject(CartService);
  private auth = inject(AuthService);

  product = signal<Product | null>(null);
  selectedProductImage = signal('');
  loading = signal<boolean>(true);
  error = signal<string>('');
  cartMessage = signal('');
  addingToCart = signal(false);
  activeTab = signal<'description' | 'specifications' | 'reviews'>('description');
  reviews = signal<ProductReview[]>([]);
  reviewsPage = signal<ProductReviewsPage | null>(null);
  reviewsLoading = signal(false);
  reviewsError = signal('');
  currentUserId = signal<number | null>(null);
  selectedReviewRating = signal(0);
  editingReviewId = signal<number | null>(null);
  submittingReview = signal(false);
  deletingReviewId = signal<number | null>(null);
  reviewSubmitMessage = signal('');
  reviewPageNumber = signal(1);
  readonly reviewPageSize = 12;

  specifications(product: Product): ProductSpecification[] {
    const source = product.specifications;
    if (Array.isArray(source)) return source;
    if (source && typeof source === 'object') {
      return Object.entries(source).map(([name, value]) => ({ name, value: String(value ?? '') }));
    }
    return [];
  }

  productImages(product: Product): string[] {
    return [...new Set([product.imageUrl, ...(product.imageUrls ?? []), ...(product.images ?? [])].filter((image): image is string => !!image))];
  }

  reviewCount(product: Product): number {
    return this.reviewsPage()?.totalCount ?? product.reviewCount ?? product.reviews?.length ?? 0;
  }

  isAuthenticated(): boolean { return this.auth.isAuthenticated(); }

  canEditReview(review: ProductReview): boolean {
    return this.isAuthenticated() && this.currentUserId() !== null && review.user?.id === this.currentUserId();
  }

  reviewAuthor(review: ProductReview): string {
    return review.userName || review.authorName || [review.user?.firstName, review.user?.lastName].filter(Boolean).join(' ') || 'მომხმარებელი';
  }

  reviewAvatar(review: ProductReview): string | null { return review.user?.details?.pictureUrl || null; }

  ratingCount(rating: number): number { return this.reviews().filter(review => review.rating === rating).length; }

  averageRating(product: Product): number {
    const count = this.reviewCount(product);
    return count ? (product.rating || 0) : 0;
  }

  selectTab(tab: 'description' | 'specifications' | 'reviews'): void {
    this.activeTab.set(tab);
    if (tab === 'reviews' && this.product() && !this.reviewsPage() && !this.reviewsLoading()) this.loadReviews(1);
  }

  loadReviews(page: number): void {
    const product = this.product();
    if (!product || this.reviewsLoading()) return;
    if (this.auth.isAuthenticated() && this.currentUserId() === null) {
      this.auth.getProfile().subscribe({ next: profile => this.currentUserId.set(profile.id), error: () => undefined });
    }
    this.reviewsLoading.set(true);
    this.reviewsError.set('');
    this.productService.getReviews(product.id, page, this.reviewPageSize).subscribe({
      next: result => {
        this.reviewsPage.set(result);
        this.reviews.set(result.items || []);
        this.reviewPageNumber.set(result.currentPage || page);
        this.reviewsLoading.set(false);
      },
      error: () => {
        this.reviewsError.set('შეფასებების ჩატვირთვა ვერ მოხერხდა. სცადე ხელახლა.');
        this.reviewsLoading.set(false);
      }
    });
  }

  submitReview(): void {
    const product = this.product();
    const rate = this.selectedReviewRating();
    if (!product || !this.isAuthenticated() || rate < 1 || rate > 5 || this.submittingReview()) return;

    this.submittingReview.set(true);
    this.reviewSubmitMessage.set('');
    const reviewId = this.editingReviewId();
    const request = reviewId === null
      ? this.productService.createReview({ productId: product.id, rate })
      : this.productService.updateReview({ reviewId, rate });
    request.subscribe({
      next: () => {
        if (reviewId === null) {
          const previousCount = this.reviewCount(product);
          const updatedCount = previousCount + 1;
          this.product.set({
            ...product,
            rating: ((product.rating * previousCount) + rate) / updatedCount,
            reviewCount: updatedCount
          });
        }
        this.selectedReviewRating.set(0);
        this.editingReviewId.set(null);
        this.reviewSubmitMessage.set(reviewId === null ? 'შეფასება წარმატებით დაემატა.' : 'შეფასება განახლდა.');
        this.reviewsPage.set(null);
        this.loadReviews(this.reviewPageNumber());
        this.submittingReview.set(false);
      },
      error: error => {
        this.reviewSubmitMessage.set(error.status === 401
          ? 'სესია დასრულებულია. ხელახლა გაიარე ავტორიზაცია.'
          : 'შეფასების დამატება ვერ მოხერხდა. სცადე ხელახლა.');
        this.submittingReview.set(false);
      }
    });
  }

  editReview(review: ProductReview): void {
    if (!this.canEditReview(review)) return;
    this.editingReviewId.set(review.id);
    this.selectedReviewRating.set(review.rating);
    this.reviewSubmitMessage.set('');
  }

  cancelReviewEdit(): void {
    this.editingReviewId.set(null);
    this.selectedReviewRating.set(0);
  }

  deleteReview(review: ProductReview): void {
    const product = this.product();
    if (!product || !this.canEditReview(review) || this.deletingReviewId() !== null) return;
    if (!window.confirm('ნამდვილად გსურს შენი შეფასების წაშლა?')) return;

    this.deletingReviewId.set(review.id);
    this.reviewSubmitMessage.set('');
    this.productService.deleteReview(review.id).subscribe({
      next: () => {
        const nextPage = this.reviews().length === 1 && this.reviewPageNumber() > 1
          ? this.reviewPageNumber() - 1
          : this.reviewPageNumber();
        this.reviewSubmitMessage.set('შეფასება წაიშალა.');
        this.productService.getProduct(product.id).subscribe({
          next: refreshedProduct => this.product.set(refreshedProduct),
          error: () => undefined
        });
        this.deletingReviewId.set(null);
        this.reviewsPage.set(null);
        this.loadReviews(nextPage);
      },
      error: error => {
        this.reviewSubmitMessage.set(error.status === 401
          ? 'სესია დასრულებულია. ხელახლა გაიარე ავტორიზაცია.'
          : 'შეფასების წაშლა ვერ მოხერხდა. სცადე ხელახლა.');
        this.deletingReviewId.set(null);
      }
    });
  }

  loginToReview(): void {
    const product = this.product();
    if (product) this.router.navigate(['/login'], { queryParams: { returnUrl: `/products/${product.id}` } });
  }

  reviewDate(value?: string): string {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('ka-GE', { dateStyle: 'long' }).format(date);
  }

  addToCart(product: Product): void {
    this.cartMessage.set('');
    if (!this.auth.isAuthenticated()) {
      this.router.navigate(['/login'], {
        queryParams: { returnUrl: '/cart', addToCart: product.id }
      });
      return;
    }
    this.addingToCart.set(true);
    this.cart.addToCart(product.id).subscribe({
      next: () => { this.addingToCart.set(false); this.cartMessage.set('კალათაში დაემატა.'); },
      error: err => { this.addingToCart.set(false); this.cartMessage.set(err.error?.detail || 'კალათაში დამატება ვერ მოხერხდა.'); }
    });
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id || isNaN(id)) {
      this.error.set('პროდუქტი ვერ მოიძებნა.');
      this.loading.set(false);
      return;
    }

    this.productService.getProduct(id).subscribe({
      next: (foundProduct) => {
        this.product.set(foundProduct);
        this.selectedProductImage.set(foundProduct.imageUrl);
        if (foundProduct.reviews?.length) this.reviews.set(foundProduct.reviews);
        this.loading.set(false);
        this.loadReviews(1);
      },
      error: (err) => {
        console.error('Product details error:', err);
        this.error.set('პროდუქტის ჩატვირთვა ვერ მოხერხდა.');
        this.loading.set(false);
      }
    });
  }
}
