import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { ConsultationFormComponent } from './consultation-form';

describe('ConsultationFormComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConsultationFormComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('renders visible labels and no marketing p-button', () => {
    const fixture = TestBed.createComponent(ConsultationFormComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('p-button')).toBeNull();
    expect(el.querySelector('label[for="contact-name"]')).toBeTruthy();
    expect(el.querySelector('label[for="contact-email"]')).toBeTruthy();
    expect(el.querySelector('#contact')).toBeTruthy();
  });

  it('shows validation errors when submitted empty', () => {
    const fixture = TestBed.createComponent(ConsultationFormComponent);
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('form');
    form?.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.consult__error').length).toBeGreaterThan(0);
    httpMock.expectNone('/api/contact');
  });

  it('posts to /api/contact on valid submit', () => {
    const fixture = TestBed.createComponent(ConsultationFormComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const nameInput = fixture.nativeElement.querySelector('#contact-name') as HTMLInputElement;
    const emailInput = fixture.nativeElement.querySelector('#contact-email') as HTMLInputElement;
    const summaryInput = fixture.nativeElement.querySelector('#contact-summary') as HTMLTextAreaElement;

    nameInput.value = 'Jamie Lee';
    nameInput.dispatchEvent(new Event('input'));
    emailInput.value = 'jamie@example.com';
    emailInput.dispatchEvent(new Event('input'));
    summaryInput.value = 'Need a site audit before we redesign.';
    summaryInput.dispatchEvent(new Event('input'));

    const interestInputs = fixture.nativeElement.querySelectorAll(
      '.consult__pill input[type="radio"]',
    ) as NodeListOf<HTMLInputElement>;
    interestInputs[1]?.click();

    fixture.detectChanges();
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).requestSubmit();
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/contact');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.interest).toBe('audit');
    req.flush({ ok: true });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.consult__success')).toBeTruthy();
  });
});