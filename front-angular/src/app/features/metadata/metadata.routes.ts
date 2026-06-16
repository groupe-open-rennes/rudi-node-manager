import { Routes } from '@angular/router'
import { AuthGuard } from '@/app/core/auth/auth.guard'

export const metadataRoutes: Routes = [
  {
    path: '',
    title: 'Gestion des métadonnées',
    canActivate: [AuthGuard],
    loadComponent: () => import('./pages/metadata/metadata.component').then((m) => m.MetadataComponent),
  },
]
