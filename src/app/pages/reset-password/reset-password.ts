import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-reset-password', standalone: true, imports: [FormsModule, RouterLink],
  template: `<div class="auth-page"><div class="auth-card"><h1>ახალი პაროლი</h1><p class="subtitle">შექმენი ახალი პაროლი შენი ანგარიშისთვის.</p><form (ngSubmit)="submit()"><div class="form-group"><label for="password">ახალი პაროლი</label><input id="password" type="password" name="password" [(ngModel)]="password" autocomplete="new-password" minlength="8" required></div><div class="form-group"><label for="confirm">გაიმეორე პაროლი</label><input id="confirm" type="password" name="confirm" [(ngModel)]="confirmPassword" autocomplete="new-password" required></div>@if(error()){<p class="error" role="alert">{{error()}}</p>}@if(success()){<p class="success" role="status">{{success()}}</p>}<button type="submit" [disabled]="loading()">{{loading()?'იცვლება...':'პაროლის შეცვლა'}}</button></form><p class="register-text"><a routerLink="/login">შესვლაზე დაბრუნება</a></p></div></div>`,
  styles: [`.auth-page{min-height:75vh;display:grid;place-items:center;padding:32px 16px;background:#f4f6fb}.auth-card{width:min(100%,430px);padding:36px;background:white;border-radius:18px;box-shadow:0 10px 35px #00000014}.auth-card h1,.subtitle{text-align:center}.auth-card h1{color:#172033}.subtitle,.register-text{color:#8991a3}.form-group{margin:22px 0}.form-group label{display:block;margin-bottom:8px}.form-group input{box-sizing:border-box;width:100%;padding:14px;border:1px solid #dce1eb;border-radius:9px}.auth-card button{width:100%;padding:14px;border:0;border-radius:9px;background:#13994a;color:white;font-weight:600;cursor:pointer}.auth-card button:disabled{opacity:.6}.error{color:#dc2626}.success{color:#16a34a}.register-text{text-align:center;margin-top:22px}.register-text a{color:#13994a}`]
})
export class ResetPassword {
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  password = '';
  confirmPassword = '';
  loading = signal(false);
  error = signal('');
  success = signal('');
  submit(): void {
    this.error.set('');
    const token = this.route.snapshot.queryParamMap.get('token') || this.route.snapshot.queryParamMap.get('Token') || '';
    if (!token) { this.error.set('აღდგენის ბმული არასწორია ან აკლია. გახსენი ბმული ელფოსტიდან.'); return; }
    if (this.password.length < 8) { this.error.set('პაროლი მინიმუმ 8 სიმბოლოს უნდა შეიცავდეს.'); return; }
    if (this.password !== this.confirmPassword) { this.error.set('პაროლები ერთმანეთს არ ემთხვევა.'); return; }
    this.loading.set(true);
    this.auth.resetPassword(token, this.password).subscribe({
      next: () => { this.loading.set(false); this.success.set('პაროლი წარმატებით შეიცვალა. ახლა შეგიძლია შეხვიდე.'); setTimeout(() => this.router.navigate(['/login']), 1200); },
      error: err => { this.loading.set(false); this.error.set(err.error?.detail || err.error?.message || 'ბმული ვადაგასულია ან არასწორია. მოითხოვე ახალი ბმული.'); }
    });
  }
}
