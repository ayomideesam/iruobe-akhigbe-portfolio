import { ChangeDetectionStrategy, Component, inject, input, linkedSignal } from '@angular/core';
import { SeasonService } from '../core/services/season.service';
import { SeasonBuntingComponent } from './season-bunting.component';
import { SeasonCalendarComponent } from './season-calendar.component';
import { SeasonCaptionComponent } from './season-caption.component';
import { SeasonDustComponent } from './season-dust.component';
import { SeasonFinaleComponent } from './season-finale.component';
import { SeasonFallComponent, SeasonFrameComponent } from './season-frame.component';
import { SeasonFuseComponent } from './season-fuse.component';
import { SeasonGlowComponent } from './season-glow.component';
import { SeasonHamperComponent } from './season-hamper.component';
import { SeasonHatComponent } from './season-hat.component';
import { SeasonLightComponent } from './season-light.component';
import { SeasonLightsComponent } from './season-lights.component';
import { SeasonOrnamentComponent } from './season-ornaments.component';
import { SeasonParcelComponent } from './season-parcel.component';
import { SeasonPostComponent } from './season-post.component';
import { SeasonRocketComponent, SeasonSocialComponent, SeasonYearComponent } from './season-parting.component';
import { SeasonRoadComponent } from './season-road.component';
import { SeasonHaltComponent, SeasonRouteComponent } from './season-route.component';
import { SeasonRuleComponent } from './season-rule.component';
import { SeasonSentComponent } from './season-sent.component';
import { SeasonSkyComponent } from './season-sky.component';
import { SeasonSoundComponent } from './season-sound.component';
import { SeasonSoonComponent } from './season-soon.component';
import { SeasonSparksComponent } from './season-sparks.component';
import { SeasonStageComponent } from './season-stage.component';
import { SeasonStampComponent } from './season-stamp.component';
import { SeasonChannelComponent } from './season-channel.component';
import { SeasonLanternComponent } from './season-lantern.component';
import { SeasonLineComponent, SeasonPegsComponent } from './season-line.component';
import { SeasonMorningComponent } from './season-morning.component';
import { SeasonNightComponent } from './season-night.component';
import { SeasonLockComponent, SeasonPowerComponent } from './season-power.component';
import { SeasonToolComponent, SeasonToolboxComponent } from './season-toolbox.component';
import { SeasonTrainComponent } from './season-train.component';
import { SeasonTricksComponent } from './season-tricks.component';
import { SeasonWindowsComponent } from './season-windows.component';
import { SeasonWrapComponent } from './season-wrap.component';

/**
 * The only part of the season that ships in the normal bundle. A component declared in an NgModule
 * cannot lazy-load through `@defer`, because the module itself holds a reference to the dependency.
 * This standalone doorway can: each part is its own chunk, fetched only on festive days.
 */
@Component({
  selector: 'app-season',
  standalone: true,
  imports: [SeasonFallComponent, SeasonFrameComponent, SeasonStageComponent, SeasonSoonComponent, SeasonSoundComponent, SeasonCaptionComponent, SeasonHatComponent, SeasonLightsComponent, SeasonSparksComponent, SeasonRoadComponent, SeasonHamperComponent, SeasonBuntingComponent, SeasonFuseComponent, SeasonFinaleComponent, SeasonDustComponent, SeasonParcelComponent, SeasonWrapComponent, SeasonLightComponent, SeasonCalendarComponent, SeasonChannelComponent, SeasonPostComponent, SeasonSkyComponent, SeasonSentComponent, SeasonOrnamentComponent, SeasonStampComponent, SeasonRuleComponent, SeasonGlowComponent, SeasonNightComponent, SeasonWindowsComponent, SeasonPowerComponent, SeasonLockComponent, SeasonToolboxComponent, SeasonToolComponent, SeasonLanternComponent, SeasonLineComponent, SeasonPegsComponent, SeasonTrainComponent, SeasonMorningComponent, SeasonHaltComponent, SeasonRouteComponent, SeasonSocialComponent, SeasonRocketComponent, SeasonYearComponent, SeasonTricksComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: contents; }
    @media print { :host { display: none; } }
    /* The hamper's own height, so the page does not jump when it arrives. */
    .hamper-room { height: calc(clamp(48px, 7vw, 96px) + min(540px, (min(100vw, 1240px) - 48px - clamp(24px, 5vw, 72px)) / 2)); }
    @media (max-width: 767px) { .hamper-room { height: calc(clamp(48px, 7vw, 96px) + 320px + min(430px, 100vw - 48px)); } }
    /* The sky over the message form is wider than the fields when there is room for it. */
    .sky-room, app-season-sky { display: block; height: clamp(280px, 34vw, 400px); margin: 0 0 34px; }
    @media (min-width: 1100px) { .sky-room, app-season-sky { margin-inline: calc(50% - min(530px, 50vw - 108px)); } }
  `,
  template: `
    @if (season.active()) {
      @switch (part()) {
        @case ('stage') { @if (season.sceneComing() && season.hero()) { <app-season-soon /> } @defer (on immediate) { <app-season-stage /> } }
        @case ('caption') { @defer (on immediate) { <app-season-caption /> } }
        @case ('sound') { @defer (on idle) { <app-season-sound /> } }
        @case ('hat') { @defer (on immediate) { <app-season-hat /> } }
        @case ('lights') { @defer (on immediate) { <app-season-lights /> } }
        @case ('sparks') { @defer (on idle) { <app-season-sparks /> } }
        @case ('hamper') { @defer (on idle) { <app-season-hamper /> } @placeholder { <div class="hamper-room"></div> } }
        @case ('bunting') { @defer (on idle) { <app-season-bunting [at]="at()" /> } }
        @case ('fuse') { @defer (on idle) { <app-season-fuse /> } }
        @case ('finale') { @defer (on idle) { <app-season-finale /> } }
        @case ('dust') { @defer (on idle) { <app-season-dust [at]="at()" /> } }
        @case ('parcel') { @defer (on idle) { <app-season-parcel [at]="at()" /> } }
        @case ('wrap') { @defer (on idle) { <app-season-wrap [at]="at()" /> } }
        @case ('light') { @defer (on idle) { <app-season-light /> } }
        @case ('calendar') { @defer (on idle) { <app-season-calendar /> } }
        @case ('channel') { @defer (on idle) { <app-season-channel [at]="at()" /> } }
        @case ('edge') { @defer (on idle) { <app-season-post kind="edge" /> } }
        @case ('lamp') { @defer (on idle) { <app-season-post kind="lamp" [at]="at()" [on]="on()" /> } }
        @case ('seal') { @defer (on idle) { <app-season-post kind="seal" [on]="on()" /> } }
        @case ('sky') { @defer (on idle) { <app-season-sky [text]="text()" /> } @placeholder { <div class="sky-room"></div> } }
        @case ('sent') { @defer (on immediate) { <app-season-sent [text]="text()" /> } }
        @case ('stamp') { @defer (on idle) { <app-season-stamp /> } }
        @case ('rule') { @defer (on idle) { <app-season-rule [count]="at() || 9" /> } }
        @case ('glow') { @defer (on idle) { <app-season-glow /> } }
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
        @case ('night') { @defer (on idle) { <app-season-night /> } }
        @case ('windows') { @defer (on idle) { <app-season-windows [at]="at()" /> } }
        @case ('power') { @defer (on idle) { <app-season-power /> } }
        @case ('lock') { @defer (on idle) { <app-season-lock /> } }
        @case ('toolbox') { @defer (on idle) { <app-season-toolbox /> } }
        @case ('tool') { @defer (on idle) { <app-season-tool [name]="text() ?? ''" /> } }
        @case ('lantern') { @defer (on idle) { <app-season-lantern [role]="text() ?? ''" /> } }
        @case ('line') { @defer (on idle) { <app-season-line /> } }
        @case ('pegs') { @defer (on idle) { <app-season-pegs /> } }
        @case ('engine') { @defer (on idle) { <app-season-train kind="engine" /> } }
        @case ('wagon') { @defer (on idle) { <app-season-train kind="wagon" /> } }
        @case ('van') { @defer (on idle) { <app-season-train kind="van" /> } }
        @case ('whistle') { @defer (on idle) { <app-season-train kind="whistle" /> } }
        @case ('morning') { @defer (on idle) { <app-season-morning /> } }
        @case ('halt') { @defer (on idle) { <app-season-halt [path]="text() ?? ''" /> } }
        @case ('route') { @defer (on idle) { <app-season-route /> } }
        @case ('social') { @defer (on idle) { <app-season-social [at]="at()" /> } }
        @case ('rocket') { @defer (on idle) { <app-season-rocket /> } }
        @case ('year') { @defer (on idle) { <app-season-year /> } }
        @case ('tricks') { @defer (on idle) { <app-season-tricks /> } }
        @case ('frame') { @defer (on immediate) { <app-season-frame [at]="at()" /> } }
        @case ('fall') { @defer (on immediate) { <app-season-fall /> } }
        @case ('road') { @defer (on idle) { <app-season-road /> } }
      }
    } @else if (season.lagoon()) {
      @switch (part()) {
        @case ('stage') { @if (season.sceneComing() && season.hero()) { <app-season-soon /> } @if (seen()) { @defer (on immediate) { <app-season-stage /> } } }
        @case ('sound') { @defer (on idle) { <app-season-sound /> } }
        @case ('caption') { @defer (on immediate) { <app-season-caption /> } }
      }
    }
  `
})
export class SeasonComponent {
  readonly part = input.required<'stage' | 'sound' | 'caption' | 'hat' | 'lights' | 'sparks' | 'road' | 'hamper' | 'bunting' | 'fuse' | 'finale' | 'dust' | 'parcel' | 'wrap' | 'light' | 'calendar' | 'channel' | 'edge' | 'lamp' | 'seal' | 'sky' | 'sent' | 'stamp' | 'rule' | 'glow' | 'dangle' | 'perch' | 'tucked' | 'peek' | 'snow' | 'bow' | 'cap' | 'bauble' | 'bulb' | 'topper' | 'night' | 'windows' | 'power' | 'lock' | 'toolbox' | 'tool' | 'lantern' | 'line' | 'pegs' | 'engine' | 'wagon' | 'van' | 'whistle' | 'morning' | 'halt' | 'route' | 'social' | 'rocket' | 'year' | 'tricks' | 'frame' | 'fall'>();
  /** Place in a repeated row. */
  readonly at = input(0);
  /** Lights a lamp, or drops the seal. */
  readonly on = input(false);
  /** Words the part shows, such as the name a visitor types. */
  readonly text = input<string | null | undefined>('');
  protected readonly season = inject(SeasonService);
  /** The visitor has been to the Home page. After the season nobody else downloads the scene, and going back finds it still there. */
  protected readonly seen = linkedSignal<boolean, boolean>({ source: () => !!this.season.hero(), computation: (home, before) => home || !!before?.value });
}
