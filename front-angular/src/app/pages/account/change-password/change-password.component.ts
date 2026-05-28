import { HttpClient } from '@angular/common/http'
import { Component } from '@angular/core'
import { AuthService } from '../../../core/auth/auth.service'
import { NavigationEnd, Router } from '@angular/router'
import { UserService } from '../../../core/auth/user.service'
import { Level } from '../../../shared/notification-template/notification-template.component'
import { FormInputComponent } from '../../../shared/form-input/form-input.component'
import { ButtonComponent } from '../../../shared/button/button.component'
import { FormsModule } from '@angular/forms'
import { SnackBarService } from '../../../core/services/snackbar.service'
import { MatIconModule } from '@angular/material/icon'

@Component({
  selector: 'app-change-password',
  imports: [FormInputComponent, ButtonComponent, FormsModule, MatIconModule],
  templateUrl: './change-password.component.html',
  styleUrl: '../account.component.scss',
})
export class ChangePasswordComponent {
  oldPassword: string = ''
  newPassword: string = ''
  confirmPassword: string = ''
  errorMessage: string = ''

  constructor(
    private http: HttpClient,
    private user: UserService,
    private router: Router,
    private readonly snackBarService: SnackBarService
  ) {}

  snackbar(message: string, level: Level): void {
    this.snackBarService.openSnackBar({ message, level }, 3000)
  }

  onSubmit() {
    this.errorMessage = ''
    const currentUser = this.user.currentUser
    if (!currentUser) {
      this.errorMessage = 'Utilisateur non chargé'
      return
    }
    this.http
      .put(
        '/api/front/change-password',
        {
          username: currentUser.username,
          password: this.oldPassword,
          newPassword: this.newPassword,
          confirmNewPassword: this.confirmPassword,
        },
        { withCredentials: true }
      )
      .subscribe({
        next: () => {
          this.router.navigate(['/']).then(() => {
            this.snackbar('Mot de passe modifié avec succès', Level.SUCCESS)
          })
        },
        error: (err) => {
          const error = err?.error
          if (typeof error === 'string') {
            this.errorMessage = error
          } else if (error?.message) {
            this.errorMessage = error.message
          } else {
            this.errorMessage = 'Erreur lors du changement de mot de passe'
          }
        },
      })
  }
}
