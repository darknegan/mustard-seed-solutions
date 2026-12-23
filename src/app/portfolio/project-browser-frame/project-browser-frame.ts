import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-project-browser-frame',
  standalone: true,
  templateUrl: './project-browser-frame.html',
  styleUrl: './project-browser-frame.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectBrowserFrameComponent {
  readonly projectName = input.required<string>();
  readonly url = input.required<string>();
  readonly domain = input.required<string>();
  readonly previewSrc = input.required<string>();
  readonly imageLoading = input<'eager' | 'lazy'>('lazy');
}