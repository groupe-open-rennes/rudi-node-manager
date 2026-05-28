import { Injectable } from '@angular/core'
import { BehaviorSubject } from 'rxjs'
import { AuthService } from '@/app/core/auth/auth.service'
import { HttpClient } from '@angular/common/http'
import { API_ENDPOINTS } from '@/app/core/constantes/API_ENDPOINTS'
import { ConnectedUser } from '@/app/core/models/user.type'

export enum Role {
  ADMIN = 'Admin',
  EDITEUR = 'Editeur',
  LECTEUR = 'Lecteur',
}

export const RoleDescription: Record<Role, string> = {
  [Role.ADMIN]: 'Administration, création et validation des comptes',
  [Role.EDITEUR]: 'Édition et suppression des métadonnées',
  [Role.LECTEUR]: 'Lecture seule des métadonnées',
}

export interface User {
  id: string
  username: string
  email: string
  roles: Role[] | null
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private user$ = new BehaviorSubject<ConnectedUser | null>(null)

  constructor(
    private http: HttpClient,
    private auth: AuthService
  ) {
    this.auth.token.subscribe(() => this.loadUser())
  }

  loadUser() {
    if (!this.auth.isLogged()) return

    this.http.get<ConnectedUser>(API_ENDPOINTS.auth.userInfo).subscribe({
      next: (user) => this.user$.next(user),
      error: () => {
        this.user$.next(null)
        this.auth.logout()
      }
    })
  }

  get currentUser() {
    return this.user$.value
  }
}
