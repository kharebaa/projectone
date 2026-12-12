import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Product } from '../../models/product.model';

interface FavoritesResponse {
  items?: Product[];
  data?: { items?: Product[] };
}

@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/favorites`;
  favorites = signal<Product[]>([]);

  load(): Observable<Product[]> {
    return this.http.get<FavoritesResponse>(`${this.apiUrl}?Take=100&Page=1`).pipe(
      map(response => response.data?.items ?? response.items ?? []),
      tap(items => this.favorites.set(items))
    );
  }

  add(productId: number): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/${productId}`, null).pipe(
      switchMap(() => this.load())
    );
  }

  remove(productId: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/${productId}`).pipe(
      switchMap(() => this.load())
    );
  }
}
