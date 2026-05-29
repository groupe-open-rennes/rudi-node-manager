import { Component } from '@angular/core'
import { Router, RouterModule } from '@angular/router'
import { ButtonComponent } from '@/app/shared/components/button/button.component'
import { MatFormFieldModule } from '@angular/material/form-field'
import { HttpClient } from '@angular/common/http'
import { AuthService } from '@/app/core/auth/auth.service'
import { FormsModule } from '@angular/forms'
import { MatIconModule } from '@angular/material/icon'
import { FormInputComponent } from '@/app/shared/components/form-input/form-input.component'
import { TranslateModule, TranslateService } from '@ngx-translate/core'

@Component({
  selector: 'app-login',
  imports: [
    RouterModule,
    ButtonComponent,
    MatFormFieldModule,
    FormsModule,
    MatIconModule,
    FormInputComponent,
    TranslateModule,
  ],
  templateUrl: './login.component.html',
  styleUrl: '../account.component.scss',
})
export class LoginComponent {
  username: string = ''
  password: string = ''
  errorMessage: string = ''

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private router: Router,
    private translate: TranslateService
  ) {}

  onSubmit() {
    this.errorMessage = ''
    this.http
      .post(
        '/manager/api/front/login',
        {
          username: this.username,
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
            this.errorMessage = this.translate.instant('auth.login.error')
          }
        },
      })
  }
}
