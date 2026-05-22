import { Routes } from '@angular/router'
import { AuthGuard, NoAuthGuard } from './core/auth/auth.guard'

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [NoAuthGuard],
    loadComponent: () => import('./pages/account/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [NoAuthGuard],
    loadComponent: () => import('./pages/account/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'forgot-password',
    canActivate: [NoAuthGuard],
    loadComponent: () =>
      import('./pages/account/forgotpassword/forgotpassword.component').then((m) => m.ForgotpasswordComponent),
  },
  {
    path: '',
    canActivate: [AuthGuard],
    loadComponent: () => import('./pages/catalogue/catalogue.component').then((m) => m.CatalogueComponent),
  },
  {
    path: 'users',
    canActivate: [AuthGuard],
    loadComponent: () => import('./pages/admin/users/users.component').then((m) => m.UsersComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
]
