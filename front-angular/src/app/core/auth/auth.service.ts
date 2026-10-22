import { Injectable } from '@angular/core'
import { Router } from '@angular/router'
import { BehaviorSubject } from 'rxjs'

@Injectable({ providedIn: 'root' })
export class AuthService {
  private token$ = new BehaviorSubject<string | null>(this.getToken())

  constructor(private router: Router) {}

  private getToken(): string | null {
    return this.getCookie('pmFrontToken')
  }

  private getCookie(name: string): string | null {
    return (
      document.cookie
        ?.split('; ')
        ?.find((row) => row.startsWith(`${name}=`))
        ?.split('=')[1] ?? null
    )
  }

  get token() {
    return this.token$.asObservable()
  }

  get currentToken() {
    return this.token$.value
  }

  refreshToken() {
    this.token$.next(this.getToken())
  }

  logout() {
    this.token$.next(null)
  }

  isLogged(): boolean {
    if (this.currentToken && !this.getToken()) {
      this.logout()
      void this.router.navigate(['/auth/login'])
    }
    return !!this.currentToken
  }
}
