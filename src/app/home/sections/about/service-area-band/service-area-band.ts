import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-service-area-band',
  standalone: true,
  templateUrl: './service-area-band.html',
  styleUrl: './service-area-band.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServiceAreaBandComponent {
  protected readonly cities: readonly string[] = [
    'Fayetteville',
    'Bentonville',
    'Rogers',
    'Springdale',
    'Remote US clients welcome',
  ];
}