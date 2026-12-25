import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-portfolio-challenge-block',
  standalone: true,
  templateUrl: './portfolio-challenge-block.html',
  styleUrl: './portfolio-challenge-block.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortfolioChallengeBlockComponent {
  readonly challenge = input.required<string>();
  readonly approach = input.required<string>();
}