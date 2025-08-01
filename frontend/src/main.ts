import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

/* import 'highlight.js/styles/default.css'; */

bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));
