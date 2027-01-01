import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { RouterTestingModule } from '@angular/router/testing';
import { FormsModule } from '@angular/forms';
import { SharedModule } from 'src/app/shared/shared.module';

import emailjs from '@emailjs/browser';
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

  describe('what the form accepts', () => {
    const email = (value: string) => { component.contactForm.controls.email.setValue(value); return component.contactForm.controls.email.valid; };

    it('should take every ordinary shape of address, including name+tag', () => {
      for (const one of ['ada@bank.com', 'ada+jobs@gmail.com', "o'brien@firm.co.uk", 'hr%uk@firm.co', 'ada@sub.firm.technology']) expect(email(one), one).toBe(true);
      for (const one of ['', 'ada', 'ada@', 'ada@bank', 'ada@bank.', 'ada@.com', 'a da@bank.com', 'ada@bank.c']) expect(email(one), one).toBe(false);
    });

    it('should not take spaces for a name or a message', () => {
      component.contactForm.controls.name.setValue('   ');
      component.contactForm.controls.message.setValue('            ');
      expect(component.contactForm.controls.name.valid).toBe(false);
      expect(component.contactForm.controls.message.valid).toBe(false);
    });
  });

  describe('sending', () => {
    const words = 'We are hiring in Lagos.';
    const text = () => fixture.nativeElement.textContent.replace(/\s+/g, ' ');
    const send = () => component.onSubmit({ preventDefault: () => undefined, target: document.createElement('form') } as unknown as Event);

    beforeEach(() => component.contactForm.patchValue({ name: 'Ada', email: 'ada@bank.com', message: words }));
    afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

    it('should keep the words and offer other ways when the message is refused', async () => {
      vi.spyOn(emailjs, 'sendForm').mockRejectedValue({ status: 500, text: 'no' });
      await send();
      fixture.detectChanges();
      expect(component.contactForm.value.message).toBe(words);
      expect(text()).toContain('Your message was not sent');
      const ways = [...fixture.nativeElement.querySelectorAll('.error-background a')].map((a: any) => a.getAttribute('href'));
      expect(ways).toEqual(['https://wa.me/2347038772342', 'mailto:iruobeakhigbe@gmail.com']);
    });

    it('should stop waiting on a dead network, and not claim to know what happened', async () => {
      vi.useFakeTimers();
      vi.spyOn(emailjs, 'sendForm').mockReturnValue(new Promise(() => undefined));
      const sent = send();
      await vi.advanceTimersByTimeAsync(31_000);
      await sent;
      fixture.detectChanges();
      expect(component.isSubmitting()).toBe(false);
      expect(text()).toContain('No answer yet');
      expect(text()).not.toContain('was not sent');
      expect(component.contactForm.value.message).toBe(words);
    });

    it('should take the old error away once a retry works', async () => {
      vi.spyOn(emailjs, 'sendForm').mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ status: 200, text: 'OK' });
      await send();
      await send();
      expect(component.showErrorMessage()).toBe(false);
      expect(component.submitSuccess()).toBe(true);
      expect(component.contactForm.value.subject).toBe("Akhigbe Iruobe I'd like to hire you!");
    });
  });
});
