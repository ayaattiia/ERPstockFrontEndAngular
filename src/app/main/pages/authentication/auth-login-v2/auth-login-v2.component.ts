import { Component, OnInit, OnDestroy, ViewEncapsulation } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UntypedFormBuilder, UntypedFormGroup, Validators } from '@angular/forms';
import { Subject, interval, Subscription } from 'rxjs';
import { takeUntil, take } from 'rxjs/operators';
import { CoreConfigService } from '@core/services/config.service';
import { AuthenticationService } from 'app/auth/service/authentication.service';

@Component({
  selector: 'app-auth-login-v2',
  templateUrl: './auth-login-v2.component.html',
  styleUrls: ['./auth-login-v2.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class AuthLoginV2Component implements OnInit, OnDestroy {
  public coreConfig: any;
  public loginForm: UntypedFormGroup;
  public loading = false;
  public submitted = false;
  public returnUrl: string;
  public error = '';
  public success = '';
  public passwordTextType: boolean;
  public passwordStrength: 'weak' | 'medium' | 'strong' | null = null;
  public countdown = 0;

  private _unsubscribeAll: Subject<any>;
  private countdownSub?: Subscription;

  constructor(
    private authenticationService: AuthenticationService,
    private _coreConfigService: CoreConfigService,
    private _formBuilder: UntypedFormBuilder,
    private _route: ActivatedRoute,
    private _router: Router
  ) {
    this._unsubscribeAll = new Subject();

    // Configure layout
    this._coreConfigService.config = {
      layout: {
        navbar: { hidden: true },
        menu: { hidden: true },
        footer: { hidden: true },
        customizer: false,
        enableLocalStorage: false
      }
    };
  }

  ngOnInit(): void {
    // Add login-page class to body for background styling
    document.body.classList.add('login-page');

    this.loginForm = this._formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });

    this.returnUrl = this._route.snapshot.queryParams['returnUrl'] || '/';

    // Password strength realtime feedback
    this.loginForm.get('password')?.valueChanges.subscribe(value => {
      this.passwordStrength = this.getPasswordStrength(value);
    });

    // Subscribe to config changes
    this._coreConfigService.config.pipe(takeUntil(this._unsubscribeAll))
      .subscribe(config => { this.coreConfig = config; });
  }

  ngOnDestroy(): void {
    // Remove login-page class from body when leaving
    document.body.classList.remove('login-page');
    
    this._unsubscribeAll.next();
    this._unsubscribeAll.complete();
    this.countdownSub?.unsubscribe();
  }

  get f() { return this.loginForm.controls; }

  togglePasswordTextType() { this.passwordTextType = !this.passwordTextType; }

  onSubmit() {
    this.submitted = true;
    this.error = '';
    this.success = '';

    if (this.loginForm.invalid) { return; }

    this.loading = true;
    this.authenticationService.login(this.f.email.value, this.f.password.value)
      .subscribe(
        response => {
          this.loading = false;
          this.success = 'Connexion réussie  Vous serez redirigé dans 3 secondes...';
          this.startCountdown(3);
        },
        err => {
          this.loading = false;
          this.error = err.error?.message || 'Connexion échouée. Vérifiez vos identifiants.';
        }
      );
  }

  private startCountdown(seconds: number) {
    this.countdown = seconds;
    this.countdownSub = interval(1000).pipe(take(seconds)).subscribe({
      next: () => this.countdown--,
      complete: () => this._router.navigate([this.returnUrl])
    });
  }

  private getPasswordStrength(password: string): 'weak' | 'medium' | 'strong' | null {
    if (!password) return null;
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    if (score <= 2) return 'weak';
    if (score <= 4) return 'medium';
    return 'strong';
  }
}
