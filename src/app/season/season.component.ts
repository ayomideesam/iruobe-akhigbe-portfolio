import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { SeasonBuntingComponent } from './season-bunting.component';
import { SeasonCaptionComponent } from './season-caption.component';
import { SeasonDustComponent } from './season-dust.component';
import { SeasonFinaleComponent } from './season-finale.component';
import { SeasonFuseComponent } from './season-fuse.component';
import { SeasonHamperComponent } from './season-hamper.component';
import { SeasonHatComponent } from './season-hat.component';
import { SeasonLightsComponent } from './season-lights.component';
import { SeasonOrnamentComponent } from './season-ornaments.component';
import { SeasonParcelComponent } from './season-parcel.component';
import { SeasonRoadComponent } from './season-road.component';
import { SeasonSparksComponent } from './season-sparks.component';
import { SeasonStageComponent } from './season-stage.component';
import { SeasonWrapComponent } from './season-wrap.component';

/**
 * The only part of the season that ships in the normal bundle. A component declared in an NgModule
 * cannot lazy-load through `@defer`, because the module itself holds a reference to the dependency.
 * This standalone doorway can: each part is its own chunk, fetched only on festive days.
 */
@Component({
  selector: 'app-season',
  standalone: true,
  imports: [SeasonStageComponent, SeasonCaptionComponent, SeasonHatComponent, SeasonLightsComponent, SeasonSparksComponent, SeasonRoadComponent, SeasonHamperComponent, SeasonBuntingComponent, SeasonFuseComponent, SeasonFinaleComponent, SeasonDustComponent, SeasonParcelComponent, SeasonWrapComponent, SeasonOrnamentComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: contents; }
    /* The hamper's own height, so the page does not jump when it arrives. */
    .hamper-room { height: calc(clamp(48px, 7vw, 96px) + min(540px, (min(100vw, 1240px) - 48px - clamp(24px, 5vw, 72px)) / 2)); }
    @media (max-width: 767px) { .hamper-room { height: calc(clamp(48px, 7vw, 96px) + 320px + min(430px, 100vw - 48px)); } }
  `,
  template: `
    @if (season.active()) {
      @switch (part()) {
        @case ('stage') { @defer (on idle) { <app-season-stage /> } }
        @case ('caption') { @defer (on immediate) { <app-season-caption /> } }
        @case ('hat') { @defer (on idle) { <app-season-hat /> } }
        @case ('lights') { @defer (on idle) { <app-season-lights /> } }
        @case ('sparks') { @defer (on idle) { <app-season-sparks /> } }
        @case ('hamper') { @defer (on idle) { <app-season-hamper /> } @placeholder { <div class="hamper-room"></div> } }
        @case ('bunting') { @defer (on idle) { <app-season-bunting [at]="at()" /> } }
        @case ('fuse') { @defer (on idle) { <app-season-fuse /> } }
        @case ('finale') { @defer (on idle) { <app-season-finale /> } }
        @case ('dust') { @defer (on idle) { <app-season-dust [at]="at()" /> } }
        @case ('parcel') { @defer (on idle) { <app-season-parcel [at]="at()" /> } }
        @case ('wrap') { @defer (on idle) { <app-season-wrap [at]="at()" /> } }
        @case ('dangle') { @defer (on idle) { <app-season-ornament kind="dangle" [at]="at()" /> } }
        @case ('perch') { @defer (on idle) { <app-season-ornament kind="perch" [at]="at()" /> } }
        @case ('tucked') { @defer (on idle) { <app-season-ornament kind="tucked" [at]="at()" /> } }
        @case ('peek') { @defer (on idle) { <app-season-ornament kind="peek" [at]="at()" /> } }
        @case ('snow') { @defer (on idle) { <app-season-ornament kind="snow" /> } }
        @case ('bow') { @defer (on idle) { <app-season-ornament kind="bow" [at]="at()" /> } }
        @case ('cap') { @defer (on idle) { <app-season-ornament kind="cap" /> } }
        @case ('bauble') { @defer (on idle) { <app-season-ornament kind="bauble" [at]="at()" /> } }
        @case ('bulb') { @defer (on idle) { <app-season-ornament kind="bulb" [at]="at()" /> } }
        @case ('topper') { @defer (on idle) { <app-season-ornament kind="topper" /> } }
        @case ('road') { @defer (on idle) { <app-season-road /> } }
      }
    }
  `
})
export class SeasonComponent {
  readonly part = input.required<'stage' | 'caption' | 'hat' | 'lights' | 'sparks' | 'road' | 'hamper' | 'bunting' | 'fuse' | 'finale' | 'dust' | 'parcel' | 'wrap' | 'dangle' | 'perch' | 'tucked' | 'peek' | 'snow' | 'bow' | 'cap' | 'bauble' | 'bulb' | 'topper'>();
  /** Place in a repeated row. */
  readonly at = input(0);
  protected readonly season = inject(SeasonService);
}
