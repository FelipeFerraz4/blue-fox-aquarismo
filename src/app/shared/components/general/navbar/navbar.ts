import { LocalizePipe } from '../../../../core/i18n/localize.pipe';
import { TranslatePipe } from '@ngx-translate/core';
import { isPlatformBrowser } from '@angular/common';
import { Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/services/auth/auth-service';
import { FeatureService } from '../../../../core/services/feature/feature-service';
import { NavbarSearch } from '../navbar-search/navbar-search';
import { LanguageSwitcher } from '../language-switcher/language-switcher';
import { UserMenu } from '../user-menu/user-menu';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [LocalizePipe, TranslatePipe, RouterModule, NavbarSearch, LanguageSwitcher, UserMenu],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class Navbar implements OnInit {
  protected auth = inject(AuthService);
  protected features = inject(FeatureService);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /**
   * Só no navegador: no prerender cada página faria uma chamada a mais à API (rate limit do build). O HTML
   * estático sai sem os links de funcionalidades desligadas e o navegador mostra os que estiverem no ar.
   */
  ngOnInit(): void {
    if (this.isBrowser) this.features.load().subscribe();
  }

  menuOpen = false;
  artigosOpen = false;
  ferramentasOpen = false;

  toggleMenu() {
    this.menuOpen = !this.menuOpen;

    if (!this.menuOpen) {
      this.artigosOpen = false;
      this.ferramentasOpen = false;
    }
  }

  toggleArtigos() {
    if (this.artigosOpen) {
      this.artigosOpen = false;
    } else {
      this.artigosOpen = true;
      this.ferramentasOpen = false;
    }
  }

  toggleFerramentas() {
    if (this.ferramentasOpen) {
      this.ferramentasOpen = false;
    } else {
      this.ferramentasOpen = true;
      this.artigosOpen = false;
    }
  }

  login() {
    this.auth.login();
  }
}
