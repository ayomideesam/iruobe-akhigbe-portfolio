import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { RouterTestingModule } from '@angular/router/testing';
import { FormsModule } from '@angular/forms';
import { SharedModule } from 'src/app/shared/shared.module';

import { ContactComponent } from './contact.component';

// Was a bare CLI scaffold with no TestBed configuration at all, so it threw on
// creation. It never surfaced because a compile error in app.component.spec.ts
// failed the whole Karma run before any spec executed.
describe('ContactComponent', () => {
  let component: ContactComponent;
  let fixture: ComponentFixture<ContactComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ContactComponent],
      imports: [SharedModule, RouterTestingModule, FormsModule, NoopAnimationsModule],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();

    fixture = TestBed.createComponent(ContactComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should end the heading with one full stop', () => {
    const heading = fixture.nativeElement.querySelector('h1').textContent.replace(/\s+/g, ' ').trim();
    expect(heading).toMatch(/Something Extraordinary\.$/);
    // The word used to be a block of its own, which dropped the full stop onto an empty line below it.
    const word = fixture.nativeElement.querySelector('h1 .gradient-text');
    expect(word.nextSibling).toBe(fixture.nativeElement.querySelector('h1 .accent-dot'));
  });

  // The season must never celebrate a message that was not sent.
  it('should show the sealed envelope only after a message has really been sent', () => {
    const has = () => !!fixture.nativeElement.querySelector('.success-background app-season');
    expect(has()).toBe(false);
    component.showErrorMessage.set(true);
    fixture.detectChanges();
    expect(has()).toBe(false);
    component.submitSuccess.set(true);
    fixture.detectChanges();
    expect(has()).toBe(true);
  });
});
