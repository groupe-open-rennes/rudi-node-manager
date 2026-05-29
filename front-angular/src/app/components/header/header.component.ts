import { Component } from '@angular/core'
import { MatIconModule } from '@angular/material/icon'
import { MatMenuModule } from '@angular/material/menu'
import { TranslateModule } from '@ngx-translate/core'
import { ButtonComponent } from '../../shared/button/button.component'
import { Router, RouterModule } from '@angular/router'
import { AuthService } from '../../core/auth/auth.service'
import { HttpClient } from '@angular/common/http'
import { UserService } from '../../core/auth/user.service'

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [MatIconModule, MatMenuModule, TranslateModule, ButtonComponent, RouterModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  constructor(
    public auth: AuthService,
    public user: UserService,
    private http: HttpClient,
    private router: Router
  ) {}

  logout() {
    const action = () => {
      this.auth.logout()
      this.router.navigate(['/login'])
    }
    this.http.get('/manager/api/front/logout', { withCredentials: true }).subscribe({
      next: action,
      error: action,
    })
  }
}
