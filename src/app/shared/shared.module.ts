import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';

import { FooterComponent } from './components/footer/footer.component';
import { HeaderComponent } from './components/header/header.component';
import { ThemeToggleComponent } from './components/theme-toggle/theme-toggle.component';
import { CompanyScrollerComponent } from './components/company-scroller/company-scroller.component';
import { LearningJourneyComponent } from './components/learning-journey/learning-journey.component';
import { ProjectCardComponent } from './components/project-card/project-card.component';
import { SpinnerComponent } from './components/spinner/spinner.component';
import { SafeHtmlPipe } from './pipes/safehtml.pipe';
import { MediaPipe } from './pipes/media.pipe';
import { ToolTipComponent } from './components/tooltips/tooltip.component';
import { RainbowHoverDirective } from './directives/rainbow-hover.directive';
import { PointerGlowDirective } from './directives/pointer-glow.directive';
import { CvLiveComponent } from '../pages/resume/live/cv-live.component';
import { PeekComponent } from './components/peek/peek.component';
import { ChannelCardComponent } from './components/channel-card/channel-card.component';
import { SketchComponent } from './components/sketch/sketch.component';
import { InViewDirective } from './directives/in-view.directive';
import { SeasonComponent } from '../season/season.component';

@NgModule({
  declarations: [
    FooterComponent,
    HeaderComponent,
    ThemeToggleComponent,
    CompanyScrollerComponent,
    LearningJourneyComponent,
    ProjectCardComponent,
    SpinnerComponent,
    ToolTipComponent,
    SafeHtmlPipe,
    MediaPipe,
    RainbowHoverDirective,
    PointerGlowDirective
  ],
  imports: [CommonModule, RouterModule, ReactiveFormsModule, SeasonComponent, CvLiveComponent, ChannelCardComponent, PeekComponent, SketchComponent, InViewDirective],
  exports: [
    FooterComponent,
    HeaderComponent,
    ThemeToggleComponent,
    CompanyScrollerComponent,
    LearningJourneyComponent,
    ProjectCardComponent,
    SpinnerComponent,
    ToolTipComponent,
    SafeHtmlPipe,
    MediaPipe,
    RainbowHoverDirective,
    PointerGlowDirective,
    SeasonComponent,
    ChannelCardComponent,
    PeekComponent,
    SketchComponent,
    InViewDirective,
    CommonModule,
    RouterModule,
    ReactiveFormsModule
  ]
})
export class SharedModule { }