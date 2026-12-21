import { Spectator, createComponentFactory } from '@ngneat/spectator/jest';
import { provideRouter } from '@angular/router';

import { LanguageService } from '../../../../core/i18n/language-service';
import { SUPPORTED_LOCALES } from '../../../../core/i18n/locales';
import { LanguageSwitcher } from './language-switcher';

describe('LanguageSwitcher', () => {
  let spectator: Spectator<LanguageSwitcher>;

  const createComponent = createComponentFactory({
    component: LanguageSwitcher,
    providers: [provideRouter([{ path: '**', children: [] }])],
  });

  beforeEach(() => {
    spectator = createComponent();
  });

  it('shows the active language short code on the trigger and lists all supported locales', () => {
    expect(spectator.query('.lang-code')?.textContent?.trim()).toBe('PT');
    expect(spectator.queryAll('.lang-list a')).toHaveLength(SUPPORTED_LOCALES.length);
    expect(spectator.query(".lang-list a[aria-current='true']")?.getAttribute('lang')).toBe('pt-BR');
  });

  it('toggles the dropdown on click and closes on Escape', () => {
    const trigger = spectator.query<HTMLButtonElement>('.lang-trigger')!;
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    spectator.click(trigger);
    expect(spectator.component.open()).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    spectator.dispatchKeyboardEvent(spectator.element, 'keydown', 'Escape');
    expect(spectator.component.open()).toBe(false);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('remembers the selected locale and closes the menu', () => {
    const rememberSpy = jest.spyOn(spectator.inject(LanguageService), 'remember');
    spectator.click('.lang-trigger');
    spectator.click(".lang-list a[lang='es']");

    expect(rememberSpy).toHaveBeenCalledWith('es');
    expect(spectator.component.open()).toBe(false);
  });
});
