import { BRAND_UI } from 'src/base/config/brand';
import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Subscription, debounceTime, distinctUntilChanged, filter } from 'rxjs';
import { HttpService } from 'src/base/services/http.service';
import { TenantController } from 'src/base/APIs/TenantController';
import { DirectionService } from 'src/app/services/layout/direction.service';
import { LocalStorageEnum } from 'src/base/enums/LocalStorageEnum';
import { BillingCycle, FALLBACK_PLANS, LANDING_SETTINGS, LandingPlan } from './landing.config';

type Role = 'employee' | 'manager' | 'hr';

/** password + confirm must match */
function samePassword(group: AbstractControl): ValidationErrors | null {
  const p = group.get('password')?.value;
  const c = group.get('confirmPassword')?.value;
  return p && c && p !== c ? { mismatch: true } : null;
}

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, TranslateModule],
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.scss'],
})
export class LandingComponent implements OnInit, OnDestroy {
  readonly brand = BRAND_UI;

  settings = LANDING_SETTINGS;
  lang = 'ar';
  dir: 'rtl' | 'ltr' = 'rtl';
  scrolled = false;
  menuOpen = false;
  isLoggedIn = false;

  role: Role = 'employee';
  roles: { id: Role; icon: string; items: string[] }[] = [
    { id: 'employee', icon: 'solar:user-rounded-linear', items: ['requests', 'attendance', 'balance', 'documents', 'evaluation'] },
    { id: 'manager', icon: 'solar:users-group-rounded-linear', items: ['approve', 'team', 'calendar', 'delegate', 'evaluate'] },
    { id: 'hr', icon: 'solar:case-round-linear', items: ['workflow', 'shifts', 'recruit', 'reports', 'settings'] },
  ];

  /** real modules of the app, grouped */
  moduleGroups = [
    {
      id: 'requests',
      modules: [
        { id: 'leaves', icon: 'solar:calendar-mark-linear' },
        { id: 'permissions', icon: 'solar:clock-circle-linear' },
        { id: 'travel', icon: 'solar:suitcase-tag-linear' },
        { id: 'training', icon: 'solar:square-academic-cap-linear' },
        { id: 'loans', icon: 'solar:wallet-money-linear' },
        { id: 'expenses', icon: 'solar:bill-list-linear' },
      ],
    },
    {
      id: 'time',
      modules: [
        { id: 'attendance', icon: 'solar:map-point-linear' },
        { id: 'shifts', icon: 'solar:calendar-linear' },
        { id: 'timekeeper', icon: 'solar:stopwatch-linear' },
      ],
    },
    {
      id: 'documents',
      modules: [
        { id: 'certificates', icon: 'solar:document-text-linear' },
        { id: 'visas', icon: 'solar:passport-linear' },
        { id: 'resignation', icon: 'solar:exit-linear' },
        { id: 'clearance', icon: 'solar:checklist-minimalistic-linear' },
      ],
    },
    {
      id: 'talent',
      modules: [
        { id: 'evaluation360', icon: 'solar:star-circle-linear' },
        { id: 'recruitment', icon: 'solar:user-plus-linear' },
        { id: 'careers', icon: 'solar:global-linear' },
        { id: 'onboarding', icon: 'solar:hand-shake-linear' },
      ],
    },
  ];

  steps = ['signup', 'setup', 'invite'];
  faqs = ['trial', 'data', 'erp', 'mobile', 'arabic', 'cancel'];
  openFaq: string | null = 'trial';

  // pricing
  cycle: BillingCycle = 'Monthly';
  plans: LandingPlan[] = FALLBACK_PLANS;
  plansFromApi = false;

  // signup
  employeeRanges = ['1-25', '26-100', '101-500', '500+'];
  submitting = false;
  submitError = '';
  codeTaken = false;
  result: { username: string; companyCode: string } | null = null;
  showPassword = false;

  form = new FormGroup(
    {
      companyName: new FormControl('', [Validators.required, Validators.maxLength(120)]),
      companyCode: new FormControl('', [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(40),
        Validators.pattern(/^[a-z0-9]+(-[a-z0-9]+)*$/),
      ]),
      employees: new FormControl('26-100', Validators.required),
      planId: new FormControl<string>('growth', Validators.required),
      firstName: new FormControl('', [Validators.required, Validators.maxLength(60)]),
      lastName: new FormControl('', [Validators.required, Validators.maxLength(60)]),
      email: new FormControl('', [Validators.required, Validators.email]),
      phone: new FormControl('', [Validators.required, Validators.pattern(/^\+?[0-9\s-]{8,16}$/)]),
      password: new FormControl('', [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/),
      ]),
      confirmPassword: new FormControl('', Validators.required),
      acceptTerms: new FormControl(false, Validators.requiredTrue),
    },
    { validators: samePassword }
  );

  private subs = new Subscription();
  private codeEdited = false;

  constructor(
    private http: HttpService,
    private direction: DirectionService,
    private translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.subs.add(
      this.direction.lang$.subscribe((l) => {
        this.lang = l || 'ar';
        this.dir = this.lang === 'ar' ? 'rtl' : 'ltr';
        document.documentElement.lang = this.lang;
      })
    );
    this.isLoggedIn = !!localStorage.getItem(LocalStorageEnum.Access_Token);
    this.loadPlans();

    // suggest a company code from the name until the user edits it
    this.subs.add(
      this.form.controls.companyName.valueChanges.subscribe((name) => {
        if (!this.codeEdited) {
          this.form.controls.companyCode.setValue(this.slugify(name || ''), { emitEvent: true });
        }
      })
    );
    this.subs.add(
      this.form.controls.companyCode.valueChanges
        .pipe(
          debounceTime(450),
          distinctUntilChanged(),
          filter(() => this.form.controls.companyCode.valid)
        )
        .subscribe((code) => this.checkCode(code!))
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  @HostListener('window:scroll')
  onScroll() {
    this.scrolled = window.scrollY > 12;
  }

  toggleLang() {
    const next = this.lang === 'ar' ? 'en' : 'ar';
    this.direction.ChooseLang(next, next === 'ar' ? 'rtl' : 'ltr');
  }

  go(id: string, planId?: string) {
    this.menuOpen = false;
    if (planId) this.form.controls.planId.setValue(planId);
    document.getElementById(id)?.scrollIntoView({ behavior: this.reducedMotion ? 'auto' : 'smooth', block: 'start' });
  }

  get reducedMotion() {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }

  get activeRole() {
    return this.roles.find((r) => r.id === this.role)!;
  }

  // ---------------- pricing ----------------
  loadPlans() {
    this.http.GET(TenantController.plans).subscribe((res) => {
      const list: any[] = res?.isSuccess && Array.isArray(res.data) ? res.data : [];
      if (!list.length) return;
      const byName = new Map<string, LandingPlan>();
      // the API returns one row per plan + cycle (PlanType Monthly / Yearly): merge rows with the same name
      list
        .filter((p) => p.status === undefined || p.status === 'Active' || p.status === 0)
        .forEach((p) => {
          const name = String(p.name ?? '').trim();
          const plan =
            byName.get(name) ??
            ({
              id: p.id,
              name,
              description: p.description,
              monthlyPrice: null,
              yearlyPrice: null,
              maxEmployees: p.maxEmployeesAllowed ?? null,
              maxAdmins: p.maxAdminAccount ?? null,
              maxTeams: p.maxTeamsAllowed ?? null,
              featured: !!p.isPromotional,
              features: [],
            } as LandingPlan);
          const type = String(p.type);
          if (type === 'Yearly' || type === '2') plan.yearlyPrice = p.price;
          else plan.monthlyPrice = p.price;
          if (type === 'Monthly' || type === '1') plan.id = p.id;
          byName.set(name, plan);
        });
      // the "contact sales" plan (no price) always closes the list
      const contact = FALLBACK_PLANS.filter((p) => p.monthlyPrice === null && p.yearlyPrice === null);
      this.plans = [...Array.from(byName.values()), ...contact];
      this.plansFromApi = true;
      if (!this.plans.some((p) => p.featured) && byName.size > 1) this.plans[1].featured = true;
      const featured = this.plans.find((p) => p.featured) ?? this.plans[0];
      this.form.controls.planId.setValue(this.planValue(featured));
    });
  }

  planValue(p: LandingPlan): string {
    return p.id != null ? String(p.id) : p.key!;
  }

  planName(p: LandingPlan) {
    return p.name || this.translate.instant('landing.plans.' + p.key + '.name');
  }

  price(p: LandingPlan): number | null {
    return this.cycle === 'Monthly' ? p.monthlyPrice : p.yearlyPrice;
  }

  /** plans to show for the selected cycle (a plan without a price for this cycle is hidden, "contact us" plans always show) */
  get visiblePlans(): LandingPlan[] {
    return this.plans.filter((p) => this.price(p) !== null || (p.monthlyPrice === null && p.yearlyPrice === null));
  }

  /** best yearly saving in %, computed from the real prices */
  get yearlySaving(): number {
    const savings = this.plans
      .filter((p) => p.monthlyPrice && p.yearlyPrice)
      .map((p) => Math.round((1 - p.yearlyPrice! / (p.monthlyPrice! * 12)) * 100));
    return savings.length ? Math.max(...savings) : 0;
  }

  get hasYearly() {
    return this.plans.some((p) => p.yearlyPrice != null);
  }

  get selectedPlan(): LandingPlan | undefined {
    return this.plans.find((p) => this.planValue(p) === this.form.controls.planId.value);
  }

  // ---------------- signup ----------------
  onCodeInput() {
    this.codeEdited = true;
    const c = this.form.controls.companyCode;
    const clean = this.slugify(c.value || '', false);
    if (clean !== c.value) c.setValue(clean);
  }

  slugify(v: string, trim = true) {
    let s = v
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-');
    s = s.replace(/-{2,}/g, '-');
    return trim ? s.replace(/^-|-$/g, '').slice(0, 40) : s.replace(/^-/, '').slice(0, 40);
  }

  checkCode(code: string) {
    this.http.GET(TenantController.checkCode, [{ key: 'code', value: code }]).subscribe((res) => {
      // only block when the API answers clearly; an unreachable endpoint never blocks signup
      this.codeTaken = !!res?.isSuccess && res.data?.available === false;
    });
  }

  invalid(name: string) {
    const c = this.form.get(name);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  submit() {
    this.submitError = '';
    if (this.form.invalid || this.codeTaken) {
      this.form.markAllAsTouched();
      const first = document.querySelector('.signup .ng-invalid:not(form)') as HTMLElement | null;
      first?.focus();
      return;
    }
    const v = this.form.getRawValue();
    const plan = this.selectedPlan;
    const body = {
      companyName: v.companyName!.trim(),
      companyCode: v.companyCode,
      employeesRange: v.employees,
      planId: plan?.id ?? null,
      planKey: plan?.id == null ? plan?.key : null,
      billingCycle: this.cycle,
      firstName: v.firstName!.trim(),
      lastName: v.lastName!.trim(),
      email: v.email!.trim(),
      phoneNumber: v.phone!.trim(),
      password: v.password,
      language: this.lang,
    };
    this.submitting = true;
    this.http.POST(TenantController.register, body).subscribe((res) => {
      this.submitting = false;
      if (res?.isSuccess) {
        this.result = {
          username: res.data?.username || body.email,
          companyCode: res.data?.companyCode || body.companyCode!,
        };
        setTimeout(() => this.go('signup'));
      } else {
        this.submitError = res?.message
          ? this.translate.instant(res.message)
          : this.translate.instant('landing.signup.errors.generic');
      }
    });
  }

  year = new Date().getFullYear();
}
