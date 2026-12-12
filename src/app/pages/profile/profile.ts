import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-profile', standalone: true, imports: [FormsModule, RouterLink],
  styleUrl: './profile.css', templateUrl: './profile.html'
})
export class Profile implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);
  firstName = '';
  lastName = '';
  email = '';
  phoneNumber = '';
  address = '';
  pictureUrl = '';
  dateOfBirth = '';
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  success = signal('');
  get displayName(): string { return `${this.firstName} ${this.lastName}`.trim() || 'მომხმარებელი'; }
  get initials(): string { return `${this.firstName[0] ?? ''}${this.lastName[0] ?? ''}`.toUpperCase() || 'U'; }

  ngOnInit(): void {
    this.loadProfile();
  }

  private loadProfile(afterSave = false): void {
    this.auth.getProfile().subscribe({
      next: profile => {
        this.firstName = profile.firstName ?? '';
        this.lastName = profile.lastName ?? '';
        this.email = profile.email ?? '';
        this.phoneNumber = profile.details?.phoneNumber ?? '';
        this.address = profile.details?.address ?? '';
        this.pictureUrl = profile.details?.pictureUrl ?? '';
        this.dateOfBirth = profile.details?.dob ? profile.details.dob.slice(0, 10) : '';
        this.loading.set(false);
        if (afterSave) this.success.set('პროფილი წარმატებით განახლდა.');
      },
      error: err => {
        this.loading.set(false);
        this.error.set(afterSave
          ? 'ცვლილებები გაიგზავნა, მაგრამ განახლებული პროფილის წაკითხვა ვერ მოხერხდა. განაახლე გვერდი და გადაამოწმე.'
          : err.error?.detail || 'პროფილის ჩატვირთვა ვერ მოხერხდა.');
      }
    });
  }

  save(): void {
    this.error.set(''); this.success.set('');
    if (!this.firstName.trim() || !this.lastName.trim() || !this.email.trim()) {
      this.error.set('სახელი, გვარი და ელფოსტა აუცილებელია.'); return;
    }
    this.saving.set(true);
    this.auth.updateProfile({
      firstName: this.firstName.trim(), lastName: this.lastName.trim(), email: this.email.trim(),
      phoneNumber: this.phoneNumber.trim(), address: this.address.trim(), pictureUrl: this.pictureUrl.trim(),
      dateOfBirth: this.dateOfBirth || null
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.loadProfile(true);
      },
      error: err => { this.saving.set(false); this.error.set(err.error?.detail || err.error?.message || 'პროფილის შენახვა ვერ მოხერხდა.'); }
    });
  }

  discardChanges(): void { this.error.set(''); this.success.set(''); this.loadProfile(); }
  logout(): void { this.auth.logout(); this.router.navigate(['/']); }
}
