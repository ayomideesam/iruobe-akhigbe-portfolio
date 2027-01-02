import { Component, NgModule } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterModule, provideRouter } from '@angular/router';
import { routes } from './app-routing.module';

@Component({ template: '', standalone: false })
class PageStub { }

@NgModule({ declarations: [PageStub], imports: [RouterModule.forChild([{ path: '', component: PageStub }])] })
class PageStubModule { }

describe('the routes', () => {
  let asked: string[];
  let router: Router;

  beforeEach(() => {
    asked = [];
    TestBed.configureTestingModule({
      providers: [provideRouter(routes.map(r => r.loadChildren
        ? { ...r, loadChildren: () => { asked.push(r.path ?? ''); return Promise.resolve(PageStubModule); } }
        : r))]
    });
    router = TestBed.inject(Router);
  });

  for (const page of ['projects', 'services', 'contact', 'resume']) {
    it(`/${page} downloads its own code and not the Home page too`, async () => {
      expect(await router.navigateByUrl(`/${page}?utm_source=x`)).toBe(true);
      expect(asked).toEqual([page]);
    });
  }

  it('the bare address, one with a campaign on it and an unknown one all open Home', async () => {
    for (const url of ['/?utm_source=linkedin', '/home', '/nowhere/at/all']) {
      expect(await router.navigateByUrl(url)).toBe(true);
      expect(router.url.split('?')[0]).toBe('/');
    }
    expect(asked).toEqual(['']);
  });
});
