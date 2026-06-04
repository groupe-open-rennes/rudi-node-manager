import { Routes } from '@angular/router'
import { AuthGuard } from '@/app/core/auth/auth.guard'

export const catalogueRoutes: Routes = [
  {
    path: '',
    title: 'Catalogue',
    canActivate: [AuthGuard],
    loadComponent: () => import('./pages/catalogue/catalogue.component').then((m) => m.CatalogueComponent),
  },
]
