import { Component } from '@angular/core'
import { Router, RouterModule } from '@angular/router'
import { ButtonComponent } from '@/app/shared/components/button/button.component'
import { MatFormFieldModule } from '@angular/material/form-field'
import { FormsModule } from '@angular/forms'
import { MatIconModule } from '@angular/material/icon'
import { FormInputComponent } from '@/app/shared/components/form-input/form-input.component'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { AccountService } from '@/app/core/services/account.service'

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
    private accountService: AccountService,
    private router: Router,
    private translate: TranslateService
  ) {}

  onSubmit() {
    this.errorMessage = ''
    this.accountService.login(this.username, this.password).subscribe({
      next: () => this.router.navigate(['/']),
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
