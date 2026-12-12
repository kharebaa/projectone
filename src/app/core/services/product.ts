
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, switchMap, forkJoin, of } from 'rxjs';

import { Product, ProductReviewsPage } from '../../models/product.model';
import { environment } from '../../../environments/environment';

export interface ProductsResult {
  items: Product[];
  totalCount: number;
}

export interface CreateReviewRequest {
  productId: number;
  rate: number;
}

export interface UpdateReviewRequest {
  reviewId: number;
  rate: number;
}

interface ProductsResponse {
  data: ProductsResult;
}

interface ProductReviewsResponse {
  data: ProductReviewsPage;
}

interface ProductResponse {
  data: Product;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/api/products`;

  getProducts(page: number = 1): Observable<ProductsResult> {
    return this.http.get<ProductsResponse>(
      `${this.apiUrl}?Take=12&Page=${page}`
    ).pipe(
      map(response => response.data)
    );
  }

  getProduct(productId: number): Observable<Product> {
    return this.http.get<ProductResponse>(`${this.apiUrl}/${productId}`).pipe(
      map(response => response.data)
    );
  }

  getReviews(productId: number, page: number = 1, take: number = 12): Observable<ProductReviewsPage> {
    return this.http.get<ProductReviewsResponse>(
      `${environment.apiUrl}/api/reviews/${productId}?Take=${take}&Page=${page}`,
      { headers: { 'X-STEP-KEY': environment.key } }
    ).pipe(map(response => response.data));
  }

  createReview(review: CreateReviewRequest): Observable<unknown> {
    return this.http.post(`${environment.apiUrl}/api/reviews`, review, {
      headers: { 'X-STEP-KEY': environment.key }
    });
  }

  updateReview(review: UpdateReviewRequest): Observable<unknown> {
    return this.http.put(`${environment.apiUrl}/api/reviews`, review, {
      headers: { 'X-STEP-KEY': environment.key }
    });
  }

  deleteReview(reviewId: number): Observable<unknown> {
    return this.http.delete(`${environment.apiUrl}/api/reviews/${reviewId}`, {
      headers: { 'X-STEP-KEY': environment.key }
    });
  }

  getAllProducts(): Observable<Product[]> {
    return this.getProducts(1).pipe(
      switchMap(firstPage => {

        const totalPages = Math.ceil(firstPage.totalCount / 12);

        if (totalPages <= 1) {
          return of(firstPage.items);
        }

        const requests = Array.from(
          { length: totalPages - 1 },
          (_, index) => this.getProducts(index + 2)
        );

        return forkJoin(requests).pipe(
          map(results => [
            ...firstPage.items,
            ...results.flatMap(result => result.items)
          ])
        );

      })
    );
  }

}
