import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { SeasonCaptionComponent } from './season-caption.component';
import { SeasonHatComponent } from './season-hat.component';
import { SeasonLightsComponent } from './season-lights.component';
import { SeasonRoadComponent } from './season-road.component';
import { SeasonSparksComponent } from './season-sparks.component';
import { SeasonStageComponent } from './season-stage.component';

/**
 * The only part of the season that ships in the normal bundle. A component declared in an NgModule
 * cannot lazy-load through `@defer`, because the module itself holds a reference to the dependency.
 * This standalone doorway can: each part is its own chunk, fetched only on festive days.
 */
@Component({
  selector: 'app-season',
  standalone: true,
  imports: [SeasonStageComponent, SeasonCaptionComponent, SeasonHatComponent, SeasonLightsComponent, SeasonSparksComponent, SeasonRoadComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `:host { display: contents; }`,
  template: `
    @if (season.active()) {
      @switch (part()) {
        @case ('stage') { @defer (on idle) { <app-season-stage /> } }
        @case ('caption') { @defer (on immediate) { <app-season-caption /> } }
        @case ('hat') { @defer (on idle) { <app-season-hat /> } }
        @case ('lights') { @defer (on idle) { <app-season-lights /> } }
        @case ('sparks') { @defer (on idle) { <app-season-sparks /> } }
        @case ('road') { @defer (on idle) { <app-season-road /> } }
      }
    }
  `
})
export class SeasonComponent {
  readonly part = input.required<'stage' | 'caption' | 'hat' | 'lights' | 'sparks' | 'road'>();
  protected readonly season = inject(SeasonService);
}
