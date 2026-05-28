import { Component } from '@angular/core'
import { ButtonComponent } from '../../../shared/button/button.component'
import { HttpClient } from '@angular/common/http'
import { DialogComponent } from '../../../shared/dialog/dialog.component'
import { MatDialog } from '@angular/material/dialog'
import { SnackBarService } from '../../../core/services/snackbar.service'
import { Level } from '../../../shared/notification-template/notification-template.component'
import { DialogManageUserComponent } from './dialog-manage-user/dialog-manage-user.component'
import { User } from '../../../core/auth/user.service'
import { MatIconModule } from '@angular/material/icon'
import { FormsModule } from '@angular/forms'

@Component({
  selector: 'app-users',
  imports: [ButtonComponent, MatIconModule, FormsModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent {
  users: User[] = []
  loading: boolean = false
  sortField: 'id' | 'username' | 'email' = 'id'
  sortDirection: 'asc' | 'desc' = 'asc'
  searchName = ''

  constructor(
    private http: HttpClient,
    private dialog: MatDialog,
    private readonly snackBarService: SnackBarService
  ) {}

  ngOnInit(): void {
    this.fetchUsers()
  }

  snackbar(message: string, level: Level): void {
    this.snackBarService.openSnackBar({ message, level }, 3000)
  }

  get arrowDirection(): string {
    if (this.sortDirection === 'asc') {
      return 'north'
    }
    return 'south'
  }

  // Fetch & Sort Users
  fetchUsers() {
    this.loading = true
    this.http
      .get<User[]>('/api/secu/users', {
        withCredentials: true,
      })
      .subscribe({
        next: (res) => {
          this.users = res
          this.loading = false
        },
        error: (err) => {
          this.loading = false
          this.snackbar('Erreur lors du chargement des users', Level.ERROR)
          console.error(err)
        },
      })
  }

  sortUsers(field: 'id' | 'username' | 'email') {
    if (this.sortField === field) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc'
    } else {
      this.sortField = field
      this.sortDirection = 'asc'
    }
  }

  get filteredSortedUsers(): User[] {
    let result = this.users
    if (this.searchName != '') {
      const name = this.searchName.toLowerCase()
      result = result.filter((user) => user.username?.toLowerCase().includes(name))
    }
    return [...result].sort((a, b) => {
      let valueA = a[this.sortField]
      let valueB = b[this.sortField]
      if (typeof valueA === 'string') valueA = valueA.toLowerCase()
      if (typeof valueB === 'string') valueB = valueB.toLowerCase()
      if (valueA < valueB) return this.sortDirection === 'asc' ? -1 : 1
      if (valueA > valueB) return this.sortDirection === 'asc' ? 1 : -1
      return 0
    })
  }

  // Delete User
  deleteUser(user: User): void {
    this.http
      .delete(`/api/secu/users/${user.id}`, {
        withCredentials: true,
      })
      .subscribe({
        next: () => {
          this.fetchUsers()
          this.snackbar(`Utilisateur "${user.username}" supprimé.`, Level.SUCCESS)
        },
        error: (err) => {
          console.error(err)
          this.snackbar('Erreur lors de la suppression.', Level.ERROR)
        },
      })
  }

  openDeleteDialog(user: User) {
    const dialogRef = this.dialog.open(DialogComponent, {
      data: {
        title: "Supprimer l'utilisateur",
        message: `Voulez-vous vraiment supprimer l'utilisateur "${user.username}" ?`,
        confirmText: 'Supprimer',
        cancelText: 'Annuler',
        isDanger: true,
      },
    })

    dialogRef.afterClosed().subscribe((runAction: boolean) => {
      if (runAction) {
        this.deleteUser(user)
      }
    })
  }

  // Reset User Password
  resetUserPassword(user: User): void {
    this.http
      .put(
        `/api/secu/users/${user.id}/reset-password`,
        {},
        {
          withCredentials: true,
          responseType: 'text',
        }
      )
      .subscribe({
        next: () => {
          this.snackbar(`Mot de passe réinitialisé pour "${user.username}".`, Level.SUCCESS)
        },
        error: (err) => {
          console.error(err)
          this.snackbar('Erreur lors de la réinitialisation.', Level.ERROR)
        },
      })
  }

  openResetPasswordDialog(user: User) {
    const dialogRef = this.dialog.open(DialogComponent, {
      data: {
        title: 'Réinitialiser le mot de passe',
        message: `Voulez-vous vraiment réinitialiser le mot de passe de "${user.username}" ?`,
        confirmText: 'Réinitialiser',
        cancelText: 'Annuler',
      },
    })

    dialogRef.afterClosed().subscribe((runAction: boolean) => {
      if (runAction) {
        this.resetUserPassword(user)
      }
    })
  }

  // Edit User
  openEditUserDialog(user: User) {
    const dialogRef = this.dialog.open(DialogManageUserComponent, {
      data: { user, mode: 'edit' },
    })

    dialogRef.afterClosed().subscribe((runAction: boolean) => {
      if (runAction) {
        this.fetchUsers()
      }
    })
  }

  // Add User
  openAddUserDialog() {
    const dialogRef = this.dialog.open(DialogManageUserComponent, {
      data: { mode: 'add' },
    })

    dialogRef.afterClosed().subscribe((runAction: boolean) => {
      if (runAction) {
        this.fetchUsers()
      }
    })
  }
}
