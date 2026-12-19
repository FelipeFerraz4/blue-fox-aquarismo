import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';

import { RelatedPosts } from './related-posts';

describe('RelatedPosts', () => {
  let component: RelatedPosts;
  let fixture: ComponentFixture<RelatedPosts>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RelatedPosts],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), provideTranslateService()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RelatedPosts);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
