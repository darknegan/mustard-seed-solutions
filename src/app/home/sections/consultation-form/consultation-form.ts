import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ButtonModule } from 'primeng/button';

type ConsultationInterest = 'website-build' | 'audit' | 'care-plan' | 'general-question';

interface InterestOption {
  readonly id: ConsultationInterest;
  readonly label: string;
}

const INTEREST_QUERY_MAP: Readonly<Record<string, ConsultationInterest>> = {
  audit: 'audit',
  'website-build': 'website-build',
  'care-plan': 'care-plan',
  'general-question': 'general-question',
};

@Component({
  selector: 'app-consultation-form',
  standalone: true,
  imports: [ReactiveFormsModule, ButtonModule],
  templateUrl: './consultation-form.html',
  styleUrl: './consultation-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsultationFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);

  protected readonly submitted = signal(false);
  protected readonly submitting = signal(false);
  protected readonly submitError = signal('');

  protected readonly interestOptions: readonly InterestOption[] = [
    { id: 'website-build', label: 'Website Build' },
    { id: 'audit', label: '$500 Audit' },
    { id: 'care-plan', label: 'Care Plan' },
    { id: 'general-question', label: 'General Question' },
  ];

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    business: ['', Validators.maxLength(160)],
    interest: ['website-build' as ConsultationInterest, Validators.required],
    summary: ['', [Validators.required, Validators.maxLength(4000)]],
    companyWebsite: [''],
  });

  public ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const raw = params.get('interest')?.trim().toLowerCase() ?? '';
      const mapped = INTEREST_QUERY_MAP[raw];
      if (mapped) {
        this.form.controls.interest.setValue(mapped);
      }
    });
  }

  protected isInvalid(controlName: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.dirty || control.touched);
  }

  protected errorFor(controlName: keyof typeof this.form.controls): string {
    const control = this.form.controls[controlName];
    if (!control.errors) {
      return '';
    }
    if (controlName === 'email' && (control.errors['email'] || control.errors['required'])) {
      return 'Enter a valid email address.';
    }
    if (control.errors['required']) {
      return 'This field is required.';
    }
    if (control.errors['maxlength']) {
      return 'This entry is too long.';
    }
    return 'Please check this field.';
  }

  protected submitForm(): void {
    this.submitError.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const value = this.form.getRawValue();

    this.http.post<{ ok: boolean }>('/api/contact', value).subscribe({
      next: () => {
        this.submitting.set(false);
        this.submitted.set(true);
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        if (err instanceof HttpErrorResponse && typeof err.error?.error === 'string') {
          this.submitError.set(err.error.error);
        } else {
          this.submitError.set(
            'Something went wrong. Please try again or email drake@mustard-seed-solutions.com.',
          );
        }
      },
    });
  }
}