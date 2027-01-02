import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { FooterComponent } from './components/footer/footer.component';
import { HeaderComponent } from './components/header/header.component';
import { SpinnerComponent } from './components/spinner/spinner.component';
import { ChannelCardComponent } from './components/channel-card/channel-card.component';
import { SafeHtmlPipe } from './pipes/safehtml.pipe';
import { CvLiveComponent } from '../pages/resume/live/cv-live.component';
import { SeasonComponent } from '../season/season.component';

/**
 * What surrounds every page. Nothing paints until this has downloaded, so it holds only what the
 * header and footer need. Parts that belong to some pages go in SharedModule, which loads with them.
 */
@NgModule({
  declarations: [FooterComponent, HeaderComponent, SpinnerComponent, SafeHtmlPipe],
  imports: [CommonModule, RouterModule, SeasonComponent, CvLiveComponent, ChannelCardComponent],
  exports: [FooterComponent, HeaderComponent, SpinnerComponent, SafeHtmlPipe]
})
export class ShellModule { }
