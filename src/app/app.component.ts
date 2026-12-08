import { Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { TranslateService } from '@ngx-translate/core';
import { RouterOutlet } from '@angular/router';
import { DirectionService } from './services/layout/direction.service';
import { CommonModule } from '@angular/common';


@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule],
  templateUrl: './app.component.html',
})
export class AppComponent implements OnInit {
  constructor(
    public directionService: DirectionService,
    private translate: TranslateService,
    private title: Title
  ) {
    // set language + direction before the first render (setting them later in a page's ngOnInit
    // changed the router-outlet [dir] during change detection: NG0100)
    this.directionService.CheckLanguage();
  }

  ngOnInit(): void {
    // Browser tab title follows the selected language
    this.translate.onLangChange.subscribe(() =>
      this.translate.get('shared.appTitle').subscribe((t) => this.title.setTitle(t))
    );
  }
}
