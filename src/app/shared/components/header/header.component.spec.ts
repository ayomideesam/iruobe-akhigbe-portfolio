import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterModule } from '@angular/router';
import { SharedModule } from '../../shared.module';
import { HeaderComponent } from './header.component';

@Component({ template: '', standalone: true })
class PageComponent {}

describe('HeaderComponent', () => {
  it('should mark the page being read in the phone menu, not always Home', async () => {
    TestBed.configureTestingModule({ imports: [SharedModule, RouterModule.forRoot([{ path: '', component: PageComponent }, { path: 'services', component: PageComponent }])] });
    const f = TestBed.createComponent(HeaderComponent), marked = () => [...(f.nativeElement as HTMLElement).querySelectorAll('.mm-link[aria-current="page"] .mm-label')].map(e => e.textContent?.trim());
    for (const [url, name] of [['/services', 'Services'], ['/', 'Home']]) {
      await TestBed.inject(Router).navigateByUrl(url); // which closes the menu
      f.componentInstance.isMenuOpen.set(true);
      f.detectChanges();
      await vi.waitFor(() => expect(marked()).toEqual([name]));
    }
  }, 15_000); // the first test here compiles the whole shared module, which a busy machine cannot do in 5 seconds
});
