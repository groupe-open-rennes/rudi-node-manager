import { Injectable } from '@angular/core'
import { HttpClient } from '@angular/common/http'
import { BehaviorSubject } from 'rxjs'
import { API_ENDPOINTS } from '@/app/core/constantes/API_ENDPOINTS'
import { AppConf } from '@/app/core/models/app-conf.type'

@Injectable({ providedIn: 'root' })
export class ConfService {
  private readonly conf$ = new BehaviorSubject<AppConf | null>(null)

  constructor(private readonly http: HttpClient) {
    this.loadConf()
  }

  private loadConf(): void {
    this.http.get<AppConf>(API_ENDPOINTS.conf).subscribe({
      next: (conf) => this.conf$.next(conf),
      error: () => this.conf$.next(null),
    })
  }

  get conf() {
    return this.conf$.asObservable()
  }

  get currentConf(): AppConf | null {
    return this.conf$.value
  }

  isPortalConnected(): boolean {
    return this.conf$.value?.portalConnected ?? false
  }

  getAppTag(): string | null {
    return this.conf$.value?.appTag || null
  }

  getGitHash(): string | null {
    return this.conf$.value?.gitHash || null
  }

  isNativeAuthEnabled(): boolean {
    return this.conf$.value?.isNativeAuthEnabled ?? true
  }
}
