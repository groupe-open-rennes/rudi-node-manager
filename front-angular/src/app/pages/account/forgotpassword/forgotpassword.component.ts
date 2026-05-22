import { Component } from '@angular/core'
import { Router, RouterModule } from '@angular/router'
import { ButtonComponent } from '../../../components/button/button.component'
import { MatFormFieldModule } from '@angular/material/form-field'
import { HttpClient } from '@angular/common/http'
import { FormsModule } from '@angular/forms'

@Component({
  selector: 'app-forgotpassword',
  imports: [RouterModule, ButtonComponent, MatFormFieldModule, FormsModule],
  templateUrl: './forgotpassword.component.html',
  styleUrl: '../account.component.scss',
})
export class ForgotpasswordComponent {
  email: string = ''
  errorMessage: string = ''

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  onSubmit() {
    this.errorMessage = ''
    this.http
      .put('/api/front/change-password', {
        email: this.email,
      })
      .subscribe({
        next: () => {
          this.router.navigate(['/login'])
        },
        error: (err) => {
          const error = err?.error
          if (typeof error === 'string') {
            this.errorMessage = error
          } else if (error?.message) {
            this.errorMessage = error.message
          } else {
            this.errorMessage = 'Erreur lors de la réinitialisation'
          }
        },
      })
  }
}
