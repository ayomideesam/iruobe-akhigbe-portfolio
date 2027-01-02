import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';
import { ShellModule } from './shared/shell.module';
import { SeasonComponent } from './season/season.component';
import { ThemeService } from './core/services/theme.service';
import { SeoService } from './core/services/seo.service';

@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    AppRoutingModule,
    ShellModule,
    SeasonComponent
  ],
  providers: [
    ThemeService,
    SeoService
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }