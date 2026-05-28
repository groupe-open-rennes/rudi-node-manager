import { Component } from '@angular/core'
import { RouterModule } from '@angular/router'
import { ButtonComponent } from '../../../shared/button/button.component'
import { MatFormFieldModule } from '@angular/material/form-field'
import { FormsModule } from '@angular/forms'
import { HttpClient } from '@angular/common/http'
import { MatIconModule } from '@angular/material/icon'
import { FormInputComponent } from '../../../shared/form-input/form-input.component'

@Component({
  selector: 'app-register',
  imports: [RouterModule, ButtonComponent, MatFormFieldModule, FormsModule, MatIconModule, FormInputComponent],
  templateUrl: './register.component.html',
  styleUrl: '../account.component.scss',
})
export class RegisterComponent {
  username: string = ''
  email: string = ''
  password: string = ''
  confirmPassword: string = ''
  errorMessage: string = ''
  successMessage: string = ''

  constructor(private http: HttpClient) {}

  onSubmit() {
    this.errorMessage = ''
    this.successMessage = ''
    this.http
      .post('/api/front/register', {
        username: this.username,
        email: this.email,
        password: this.password,
        confirmPassword: this.confirmPassword,
      })

      .subscribe({
        next: () => {
          this.successMessage = "Compte créé. Contactez l'administrateur pour la validation de votre compte"
        },
        error: (err) => {
          const error = err?.error
          if (typeof error === 'string') {
            this.errorMessage = error
          } else if (error?.message) {
            this.errorMessage = error.message
          } else {
            this.errorMessage = 'Erreur lors de la création du compte'
          }
        },
      })
  }
}
