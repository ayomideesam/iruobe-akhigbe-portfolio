import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { SeasonCaptionComponent } from './season-caption.component';
import { SeasonStageComponent } from './season-stage.component';

/**
 * The only part of the season that ships in the normal bundle. A component declared in an NgModule
 * cannot lazy-load through `@defer`, because the module itself holds a reference to the dependency.
 * This standalone doorway can: the scene is its own chunk, fetched only on festive days.
 */
@Component({
  selector: 'app-season',
  standalone: true,
  imports: [SeasonStageComponent, SeasonCaptionComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `:host { display: contents; }`,
  template: `
    @if (season.active()) {
      @if (part() === 'stage') { @defer (on idle) { <app-season-stage /> } }
      @else { @defer (on immediate) { <app-season-caption /> } }
    }
  `
})
export class SeasonComponent {
  readonly part = input.required<'stage' | 'caption'>();
  protected readonly season = inject(SeasonService);
}
