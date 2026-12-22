
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [FormsModule, RouterLink],

  template: `
    <div class="auth-page">
      <div class="auth-card">

        <h1>პაროლის აღდგენა</h1>

        <p class="subtitle">
          მიუთითე ელფოსტა და გამოგიგზავნით აღდგენის ბმულს.
        </p>

        <form (ngSubmit)="submit()">

          <div class="form-group">
            <label for="email">ელფოსტა</label>

            <input
              id="email"
              type="email"
              name="email"
              [(ngModel)]="email"
              autocomplete="email"
              placeholder="შეიყვანე ელფოსტა"
              required
            />
          </div>

          @if (error()) {
            <p class="error" role="alert">
              {{ error() }}
            </p>
          }

          @if (success()) {
            <p class="success" role="status">
              {{ success() }}
            </p>
          }

          <button type="submit" [disabled]="loading()">
            {{ loading() ? 'იგზავნება...' : 'აღდგენის ბმულის გაგზავნა' }}
          </button>

        </form>

        <p class="register-text">
          <a routerLink="/login">შესვლაზე დაბრუნება</a>
        </p>

      </div>
    </div>
  `,

  styles: [`

    :host {
      display: block;
      min-height: 100vh;
      --purple: #927aff;
      --blue: #536bff;
      --text: #f5f4ff;
      --muted: #999bb8;
    }

    /* MAIN PAGE */

    .auth-page {
      position: relative;
      isolation: isolate;

      min-height: 100vh;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: center;

      padding: 65px 20px;
      overflow: hidden;

      /* Global Aurora background */
      background: transparent;
    }

    /* CARD */

    .auth-card {
      position: relative;
      z-index: 1;

      width: min(430px, 100%);
      box-sizing: border-box;
      padding: 42px 38px;
      overflow: hidden;

      background: linear-gradient(
        145deg,
        rgba(29, 29, 63, .82),
        rgba(12, 14, 32, .89)
      );

      border: 1px solid rgba(160, 143, 255, .25);
      border-radius: 25px;

      backdrop-filter: blur(25px);
      -webkit-backdrop-filter: blur(25px);

      box-shadow:
        0 30px 90px rgba(0, 0, 0, .4),
        inset 0 1px 0 rgba(255, 255, 255, .08);

      animation: authReveal .8s cubic-bezier(.2, .8, .2, 1) both;
    }

    /* TOP GLOW */

    .auth-card::before {
      content: "";
      position: absolute;
      top: 0;
      left: 10%;

      width: 80%;
      height: 2px;

      background: linear-gradient(
        90deg,
        transparent,
        #927aff,
        #536bff,
        transparent
      );

      box-shadow: 0 0 25px rgba(146, 122, 255, .8);
    }

    /* CARD DECORATION */

    .auth-card::after {
      content: "";
      position: absolute;

      top: -100px;
      right: -100px;

      width: 190px;
      height: 190px;

      border: 1px solid rgba(151, 130, 255, .12);
      border-radius: 50%;

      box-shadow:
        0 0 0 20px rgba(151, 130, 255, .025),
        0 0 0 40px rgba(151, 130, 255, .02);

      pointer-events: none;
    }

    /* TITLE */

    .auth-card h1 {
      position: relative;
      z-index: 1;

      margin: 0;

      color: transparent;

      background: linear-gradient(
        110deg,
        #fff,
        #b9aaff 70%,
        #829aff
      );

      background-clip: text;
      -webkit-background-clip: text;

      font-size: clamp(27px, 5vw, 36px);
      font-weight: 900;
      letter-spacing: -1.2px;
      text-align: center;
    }

    .subtitle {
      margin: 14px 0 32px;

      color: var(--muted);

      font-size: 13px;
      line-height: 1.8;
      text-align: center;
    }

    /* FORM */

    .auth-card form {
      position: relative;
      z-index: 2;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 10px;

      margin-bottom: 23px;
    }

    .form-group label {
      color: #dedaff;

      font-size: 13px;
      font-weight: 700;
      letter-spacing: .3px;
    }

    /* INPUT */

    .form-group input {
      width: 100%;
      height: 55px;
      box-sizing: border-box;
      padding: 0 17px;

      outline: none;

      border: 1px solid rgba(155, 143, 255, .19);
      border-radius: 13px;

      color: white;
      background: rgba(255, 255, 255, .045);

      font-family: inherit;
      font-size: 14px;

      transition:
        border-color .3s ease,
        background .3s ease,
        box-shadow .3s ease;
    }

    .form-group input::placeholder {
      color: #6f7294;
    }

    .form-group input:hover {
      border-color: rgba(155, 143, 255, .4);
    }

    .form-group input:focus {
      border-color: #927aff;

      background: rgba(127, 102, 255, .07);

      box-shadow:
        0 0 0 4px rgba(146, 122, 255, .1),
        0 0 25px rgba(146, 122, 255, .09);
    }

    /* BUTTON */

    .auth-card form button {
      position: relative;

      width: 100%;
      min-height: 56px;
      margin-top: 12px;
      padding: 12px 16px;

      overflow: hidden;

      border: 0;
      border-radius: 14px;

      color: white;

      background: linear-gradient(
        110deg,
        #795cff,
        #496bff
      );

      font-family: inherit;
      font-size: 14px;
      font-weight: 850;
      letter-spacing: .3px;

      cursor: pointer;

      box-shadow: 0 10px 30px rgba(91, 82, 255, .3);

      transition:
        transform .3s ease,
        box-shadow .3s ease,
        opacity .3s ease;
    }

    .auth-card form button::before {
      content: "";
      position: absolute;

      top: 0;
      left: -110%;

      width: 65%;
      height: 100%;

      transform: skewX(-20deg);

      background: linear-gradient(
        90deg,
        transparent,
        rgba(255, 255, 255, .3),
        transparent
      );

      transition: left .65s ease;
    }

    .auth-card form button:hover:not(:disabled)::before {
      left: 140%;
    }

    .auth-card form button:hover:not(:disabled) {
      transform: translateY(-3px);

      box-shadow: 0 15px 40px rgba(91, 82, 255, .48);
    }

    .auth-card form button:active:not(:disabled) {
      transform: scale(.98);
    }

    .auth-card form button:disabled {
      opacity: .55;
      cursor: not-allowed;
    }

    /* ERROR */

    .error {
      padding: 13px 15px;

      border: 1px solid rgba(255, 88, 112, .25);
      border-radius: 11px;

      color: #ff879b;
      background: rgba(255, 65, 90, .08);

      font-size: 12px;
      line-height: 1.6;
    }

    /* SUCCESS */

    .success {
      padding: 13px 15px;

      border: 1px solid rgba(76, 255, 171, .2);
      border-radius: 11px;

      color: #8dffc2;
      background: rgba(55, 255, 160, .07);

      font-size: 12px;
      line-height: 1.6;
    }

    /* BACK TO LOGIN */

    .register-text {
      position: relative;
      z-index: 2;

      margin: 28px 0 0;

      color: #9294b5;

      font-size: 13px;
      text-align: center;
    }

    .register-text a {
      color: #a995ff;

      font-weight: 800;
      text-decoration: none;

      transition: color .3s ease;
    }

    .register-text a:hover {
      color: white;
      text-decoration: underline;
    }

    /* ANIMATION */

    @keyframes authReveal {
      from {
        opacity: 0;
        transform: translateY(35px) scale(.97);
        filter: blur(8px);
      }

      to {
        opacity: 1;
        transform: translateY(0) scale(1);
        filter: blur(0);
      }
    }

    /* RESPONSIVE */

    @media (max-width: 520px) {
      .auth-page {
        padding: 35px 16px;
      }

      .auth-card {
        padding: 35px 24px;
        border-radius: 22px;
      }

      .auth-card h1 {
        font-size: 30px;
      }
    }

    /* REDUCED MOTION */

    @media (prefers-reduced-motion: reduce) {
      *,
      *::before,
      *::after {
        animation-duration: .01ms !important;
        transition-duration: .01ms !important;
      }
    }

  `]
})

export class ForgotPassword {

  private auth = inject(AuthService);

  email = '';

  loading = signal(false);
  error = signal('');
  success = signal('');

  submit(): void {
    this.error.set('');
    this.success.set('');

    const email = this.email.trim().toLowerCase();

    if (!email) {
      this.error.set('შეიყვანე ელფოსტის მისამართი.');
      return;
    }

    this.loading.set(true);

    this.auth.requestPasswordReset(email).subscribe({
      next: () => {
        this.loading.set(false);

        this.success.set(
          'თუ ეს ელფოსტა რეგისტრირებულია, აღდგენის ბმული გამოგზავნილია.'
        );
      },

      error: err => {
        this.loading.set(false);

        this.error.set(
          err.error?.detail ||
          err.error?.message ||
          'მოთხოვნა ვერ შესრულდა. სცადე მოგვიანებით.'
        );
      }
    });
  }
}
