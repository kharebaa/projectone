import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Product } from '../../models/product.model';

export interface CartItem {
  id: number;
  quantity: number;
  price: number;
  totalPrice: number;
  product: Product;
}

interface CartResponse {
  items?: CartItem[];
  totalCount?: number;
  totalPages?: number;
  currentPage?: number;
  data?: CartResponse | CartItem[];
  $values?: CartItem[];
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/cart`;
  cartItems = signal<CartItem[]>([]);

  loadCart(): Observable<CartItem[]> {
    return this.http.get<CartResponse | CartItem[]>(`${this.apiUrl}?Take=100&Page=1`).pipe(
      map(response => {
        if (Array.isArray(response)) return response;

        const payload = response?.data ?? response;
        if (Array.isArray(payload)) return payload;
        return payload?.items ?? payload?.$values ?? [];
      }),
      tap(items => this.cartItems.set(items))
    );
  }

  addToCart(productId: number, quantity = 1): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/add-to-cart`, { productId, quantity }).pipe(
      switchMap(() => this.loadCart())
    );
  }

  updateQuantity(itemId: number, quantity: number): Observable<unknown> {
    return this.http.put(`${this.apiUrl}/edit-quantity`, { itemId, quantity }).pipe(
      switchMap(() => this.loadCart())
    );
  }

  removeFromCart(productId: number, fallbackCartItemId?: number): Observable<unknown> {
    const deleteItem = (id: number) => this.http.delete(`${this.apiUrl}/remove-from-cart/${id}`);
    const confirmRemoval = (error: unknown) => this.loadCart().pipe(
      map(items => {
        if (items.some(item => item.product?.id === productId)) {
          throw error;
        }
        return items;
      })
    );

    const firstId = fallbackCartItemId && fallbackCartItemId !== productId
      ? fallbackCartItemId
      : productId;
    const secondId = firstId === productId ? fallbackCartItemId : productId;

    return deleteItem(firstId).pipe(
      catchError(firstError => {
        const detail = typeof firstError.error === 'string'
          ? firstError.error
          : firstError.error?.detail || firstError.error?.message || '';
        const notFound = firstError.status === 404 || /cart item not found/i.test(detail);
        if (!notFound) return throwError(() => firstError);

        if (secondId && secondId !== firstId) {
          return deleteItem(secondId).pipe(
            catchError(secondError => secondError.status === 404
              ? confirmRemoval(secondError)
              : throwError(() => secondError))
          );
        }

        return confirmRemoval(firstError);
      }),
      switchMap(() => this.loadCart())
    );
  }

  checkout(): Observable<CartItem[]> {
    return this.http.post(`${environment.apiUrl}/api/users/checkout`, null).pipe(
      switchMap(() => this.loadCart())
    );
  }

  getTotalItems(): number { return this.cartItems().reduce((sum, item) => sum + item.quantity, 0); }
  getTotalPrice(): number { return this.cartItems().reduce((sum, item) => sum + item.totalPrice, 0); }
}
