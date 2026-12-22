
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { Header } from './shared/header/header';
import { Footer } from './shared/footer/footer';
import { AuroraBackgroundComponent } from './shared/aurora-background/aurora-background';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer, AuroraBackgroundComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {}
