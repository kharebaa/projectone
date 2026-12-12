
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

interface AuthResponse {
  accessToken?: string;
  refreshToken?: string;
  data?: {
    accessToken?: string;
    refreshToken?: string;
  };
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface UserProfile {
  id: number;
  email: string;
  role: string;
  firstName: string;
  lastName: string;
  details: { phoneNumber?: string; address?: string; dob?: string; pictureUrl?: string };
}

interface UserProfileResponse {
  data?: UserProfile;
  [key: string]: unknown;
}

export interface UpdateProfileRequest {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  address: string;
  pictureUrl: string;
  dateOfBirth: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  authenticated = signal(!!localStorage.getItem('accessToken'));
  userProfile = signal<UserProfile | null>(null);

  register(details: RegisterRequest): Observable<unknown> {
    return this.http.post<unknown>(
      `${environment.apiUrl}/api/auth/register`,
      details
    );
  }

  requestPasswordReset(email: string): Observable<unknown> {
    return this.http.post<unknown>(
      `${environment.apiUrl}/api/auth/forget-password/${encodeURIComponent(email)}`,
      null
    );
  }

  resendEmailVerification(email: string): Observable<unknown> {
    return this.http.post<unknown>(
      `${environment.apiUrl}/api/auth/resend-email-verification/${encodeURIComponent(email)}`,
      null
    );
  }

  resetPassword(token: string, password: string): Observable<unknown> {
    return this.http.put<unknown>(
      `${environment.apiUrl}/api/auth/reset-password`,
      { token, password }
    );
  }

  isAuthenticated(): boolean {
    return this.authenticated();
  }

  getProfile(): Observable<UserProfile> {
    return this.http.get<UserProfileResponse>(`${environment.apiUrl}/api/users/me`).pipe(
      map(response => (response.data ?? response) as UserProfile),
      tap(profile => this.userProfile.set(profile))
    );
  }

  updateProfile(profile: UpdateProfileRequest): Observable<unknown> {
    return this.http.put(`${environment.apiUrl}/api/users`, profile);
  }

  changePassword(currentPassword: string, newPassword: string): Observable<unknown> {
    return this.http.put(`${environment.apiUrl}/api/users/change-password`, {
      currentPassword,
      newPassword
    });
  }

  deleteProfile(): Observable<unknown> {
    return this.http.delete(`${environment.apiUrl}/api/users/delete-profile`);
  }

  logout(): void {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    this.authenticated.set(false);
    this.userProfile.set(null);
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${environment.apiUrl}/api/auth/login`,
      { email, password }
    ).pipe(
      tap(response => this.saveTokens(response))
    );
  }

  verifyEmail(email: string, code: string): Observable<AuthResponse> {
    return this.http.put<AuthResponse>(
      `${environment.apiUrl}/api/auth/verify-email`,
      { email, code }
    ).pipe(
      tap(response => this.saveTokens(response))
    );
  }

  private saveTokens(response: AuthResponse): void {
    const accessToken = response.accessToken ?? response.data?.accessToken;
    const refreshToken = response.refreshToken ?? response.data?.refreshToken;
    if (!accessToken) {
      throw new Error('Auth API response did not include an access token.');
    }
    localStorage.setItem('accessToken', accessToken);
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken);
    } else {
      localStorage.removeItem('refreshToken');
    }
    this.authenticated.set(true);
  }
}
