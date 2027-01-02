import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';

import { PortalRequestService } from '@app/shared/services/portal-request.service';

import {
  PORTAL_REQUEST_MAX_DETAILS,
  PORTAL_REQUEST_MAX_SHORT,
} from '../../../../shared/portal-request';

interface IssueTip {
  readonly label: string;
  readonly description: string;
}

@Component({
  selector: 'app-dashboard-report-issue-page',
  standalone: true,
  imports: [ButtonModule, ReactiveFormsModule],
  templateUrl: './dashboard-report-issue-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardReportIssuePageComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly portalRequests = inject(PortalRequestService);

  protected readonly submitted = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');

  protected readonly form = this.fb.group({
    pageUrl: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(PORTAL_REQUEST_MAX_SHORT),
      ],
    ],
    issueType: ['Something looks wrong', Validators.required],
    device: ['Desktop computer', Validators.required],
    details: [
      '',
      [
        Validators.required,
        Validators.minLength(12),
        Validators.maxLength(PORTAL_REQUEST_MAX_DETAILS),
      ],
    ],
  });

  protected readonly tips: readonly IssueTip[] = [
    {
      label: 'Where you saw it',
      description: 'A page name or link helps us find the problem quickly.',
    },
    {
      label: 'What you expected',
      description: 'Tell us what should have happened instead.',
    },
    {
      label: 'What you were using',
      description: 'Phone, tablet, or computer details help us test the same way.',
    },
  ];

  protected isInvalid(controlName: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.dirty || control.touched);
  }

  protected errorFor(controlName: keyof typeof this.form.controls): string {
    const control = this.form.controls[controlName];
    if (!control.errors) {
      return '';
    }
    if (control.errors['required']) {
      return 'Please fill this in so we can look into it.';
    }
    if (control.errors['minlength']) {
      const requested: number = control.errors['minlength'].requiredLength;
      return `A little more detail helps—try at least ${requested} characters.`;
    }
    if (control.errors['maxlength']) {
      const limit: number = control.errors['maxlength'].requiredLength;
      return `Please keep this under ${limit} characters.`;
    }
    return 'Please check this field.';
  }

  protected async submit(): Promise<void> {
    if (this.submitting()) {
      return;
    }
    this.submitted.set(false);
    this.errorMessage.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const error = await this.portalRequests.send({ kind: 'issue', ...this.form.getRawValue() });
    this.submitting.set(false);

    if (error) {
      this.errorMessage.set(error);
      return;
    }
    this.form.reset();
    this.submitted.set(true);
  }
}
