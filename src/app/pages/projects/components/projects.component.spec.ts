import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { RouterTestingModule } from '@angular/router/testing';
import { FormsModule } from '@angular/forms';
import { SharedModule } from 'src/app/shared/shared.module';

import { ProjectsComponent } from './projects.component';

// Was a bare CLI scaffold with no TestBed configuration at all, so it threw on
// creation. It never surfaced because a compile error in app.component.spec.ts
// failed the whole Karma run before any spec executed.
describe('ProjectsComponent', () => {
  let component: ProjectsComponent;
  let fixture: ComponentFixture<ProjectsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ProjectsComponent],
      imports: [SharedModule, RouterTestingModule, FormsModule, NoopAnimationsModule],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();

    fixture = TestBed.createComponent(ProjectsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show the drawing whole after the last screen of every project', () => {
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('dialog.shot-lightbox');
    dialog.showModal = dialog.close = () => {};
    const open: HTMLButtonElement[] = [...fixture.nativeElement.querySelectorAll('.fp-sketch-open')];
    expect(open.length).toBe(component.projects.length);

    component.projects.forEach((project, i) => {
      open[i].click();
      fixture.detectChanges();
      const { sketch, sketchOf } = component.getSceneMeta(project.id);
      const drawing = dialog.querySelector<HTMLImageElement>('.shot-lightbox-drawing')!;
      expect(drawing.getAttribute('src')).toBe(`assets/sketches/${sketch}.webp`);
      expect(drawing.alt).toBe(sketchOf);
      expect(sketchOf).not.toBe('');

      component.stepShot(1);
      expect(component.lightbox!.index).toBe(0);
      component.stepShot(-1);
      expect(component.lightbox!.index).toBe(project.images!.length);
    });
  });
});
