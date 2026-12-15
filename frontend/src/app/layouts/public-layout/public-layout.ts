import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { environment } from '../../../environments/environment';
import { WhatsappButton } from '../../shared/components/whatsapp-button/whatsapp-button';

@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, WhatsappButton],
  templateUrl: './public-layout.html',
})
export class PublicLayout {
  protected readonly siteName = environment.siteName;
  protected readonly year = new Date().getFullYear();
  protected readonly menuOpen = signal(false);

  protected readonly nav = [
    { label: 'Home', path: '/', exact: true },
    { label: 'Properties', path: '/properties', exact: false },
    { label: 'Residential', path: '/properties/residential', exact: false },
    { label: 'Commercial', path: '/properties/commercial', exact: false },
    { label: 'Plots', path: '/properties/plot', exact: false },
    { label: 'About Us', path: '/about-us', exact: true },
    { label: 'Contact Us', path: '/contact-us', exact: true },
  ];
}
