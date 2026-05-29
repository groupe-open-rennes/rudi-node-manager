import { Component } from '@angular/core'
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar'
import { SnackBarService } from '@/app/core/services/snackbar.service'
import { Level } from '@/app/shared/components/notification-template/notification-template.component'
import { ButtonComponent } from '@/app/shared/components/button/button.component'

@Component({
  selector: 'app-catalogue',
  standalone: true,
  imports: [MatSnackBarModule, ButtonComponent],
  templateUrl: './catalogue.component.html',
  styleUrl: './catalogue.component.scss',
})
export class CatalogueComponent {
  Level = Level

  constructor(
    private snackBar: MatSnackBar,
    private readonly snackBarService: SnackBarService
  ) {}

  openSnackBar() {
    this.snackBar.open('Snackbar', 'Fermer', {
      duration: 3000,
    })
  }

  openSnackBarService(level: Level, text: string) {
    this.snackBarService.openSnackBar(
      {
        message: text,
        level: level,
      },
      3000
    )
  }
}
