import { Component } from '@angular/core'
import { Router, RouterModule } from '@angular/router'
import { ButtonComponent } from '../../../components/button/button.component'
import { MatFormFieldModule } from '@angular/material/form-field'
import { HttpClient } from '@angular/common/http'
import { AuthService } from '../../../core/auth/auth.service'
import { FormsModule } from '@angular/forms'

@Component({
  selector: 'app-login',
  imports: [RouterModule, ButtonComponent, MatFormFieldModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: '../account.component.scss',
})
export class LoginComponent {
  email: string = ''
  password: string = ''
  errorMessage: string = ''

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private router: Router
  ) {}

  onSubmit() {
    this.errorMessage = ''
    this.http
      .post(
        '/api/front/login',
        {
          username: this.email,
          password: this.password,
        },
        { withCredentials: true }
      )
      .subscribe({
        next: () => {
          this.auth.refreshToken()
          this.router.navigate(['/'])
        },
        error: (err) => {
          const error = err?.error
          if (typeof error === 'string') {
            this.errorMessage = error
          } else if (error?.message) {
            this.errorMessage = error.message
          } else {
            this.errorMessage = 'Erreur lors de la connexion'
          }
        },
      })
  }
}
