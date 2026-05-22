import { Injectable } from '@angular/core'
import { BehaviorSubject } from 'rxjs'
import { AuthService } from './auth.service'
import { HttpClient } from '@angular/common/http'

@Injectable({ providedIn: 'root' })
export class UserService {
  private user$ = new BehaviorSubject<any>(null)

  constructor(
    private http: HttpClient,
    private auth: AuthService
  ) {
    this.auth.token.subscribe(() => this.loadUser())
  }

  loadUser() {
    if (!this.auth.isLogged()) return

    this.http.get('/api/front/user-info').subscribe({
      next: (user) => this.user$.next(user),
      error: () => {
        this.user$.next(null)
        this.auth.logout()
      }
    })
  }

  get user() {
    return this.user$.asObservable()
  }

  get currentUser() {
    return this.user$.value
  }

  isAdmin(): boolean {
    return this.currentUser?.roles?.some((role: string) => ['Admin', 'SuperAdmin'].includes(role))
  }

  isEditor(): boolean {
    return this.currentUser?.roles?.some((role: string) => ['Admin', 'SuperAdmin', 'Editeur'].includes(role))
  }
}
