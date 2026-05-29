import { Routes } from '@angular/router'
import { AuthGuard, NoAuthGuard } from '@/app/core/auth/auth.guard'

export const routes: Routes = [
  {
    path: 'login',
    title: 'Connexion',
    canActivate: [NoAuthGuard],
    loadComponent: () => import('@/app/pages/account/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    title: 'Inscription',
    canActivate: [NoAuthGuard],
    loadComponent: () => import('@/app/pages/account/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'change-password',
    title: 'Changer de mot de passe',
    canActivate: [AuthGuard],
    loadComponent: () =>
      import('@/app/pages/account/change-password/change-password.component').then((m) => m.ChangePasswordComponent),
  },
  {
    path: '',
    title: 'Catalogue',
    canActivate: [AuthGuard],
    loadComponent: () => import('@/app/pages/catalogue/catalogue.component').then((m) => m.CatalogueComponent),
  },
  {
    path: 'users',
    title: 'Gestion des utilisateurs',
    canActivate: [AuthGuard],
    loadComponent: () => import('@/app/pages/admin/users/users.component').then((m) => m.UsersComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
]
