import { Routes } from '@angular/router'

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./features/catalogue/catalogue.routes').then((m) => m.catalogueRoutes),
  },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.authRoutes),
  },
  {
    path: 'users',
    loadChildren: () => import('./features/users/users.routes').then((m) => m.usersRoutes),
  },
  {
    path: 'producers',
    loadChildren: () => import('./features/producers/producers.routes').then((m) => m.producersRoutes),
  },
  {
    path: '**',
    redirectTo: '',
  },
]
