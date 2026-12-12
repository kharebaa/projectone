export interface Category {
  id: number;
  name: string;
  imageUrl: string;
  description: string;
  productCount: number;
  canDelete: boolean;
}

export interface Product {
  id: number;
  stock: number;
  name: string;
  brand: string;
  model: string;
  price: number;
  imageUrl: string;
  imageUrls?: string[] | null;
  images?: string[] | null;
  isFavorite: boolean;
  rating: number;
  createdAt: string;
  canDelete: boolean;
  category: Category;
  description?: string | null;
  specifications?: Record<string, string | number | boolean | null> | ProductSpecification[] | null;
  reviews?: ProductReview[] | null;
  reviewCount?: number;
}

export interface ProductSpecification {
  name?: string;
  key?: string;
  label?: string;
  value: string | number | boolean;
}

export interface ProductReview {
  id: number;
  userName?: string;
  authorName?: string;
  createdAt?: string;
  rating: number;
  comment?: string | null;
  user?: {
    id?: number;
    firstName?: string;
    lastName?: string;
    details?: { pictureUrl?: string | null } | null;
  } | null;
}

export interface ProductReviewsPage {
  items: ProductReview[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  hasMore: boolean;
}
