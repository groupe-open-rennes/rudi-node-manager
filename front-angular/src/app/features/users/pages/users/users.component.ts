import { Component } from '@angular/core'
import { ButtonComponent } from '@/app/shared/components/button/button.component'
import { DialogComponent } from '@/app/shared/components/dialog/dialog.component'
import { MatDialog } from '@angular/material/dialog'
import { SnackBarService } from '@/app/core/services/snackbar.service'
import { Level } from '@/app/shared/components/notification-template/notification-template.component'
import { DialogManageUserComponent } from '../../components/dialog-manage-user/dialog-manage-user.component'
import { User } from '@/app/core/models/user.type'
import { MatIconModule } from '@angular/material/icon'
import { FormsModule } from '@angular/forms'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { UsersService } from '@/app/core/services/users.service'

@Component({
  selector: 'app-users',
  imports: [ButtonComponent, MatIconModule, FormsModule, TranslateModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent {
  users: User[] = []
  loading: boolean = false
  sortField: 'id' | 'username' | 'email' = 'id'
  sortDirection: 'asc' | 'desc' = 'asc'
  search = ''

  constructor(
    private usersService: UsersService,
    private dialog: MatDialog,
    private readonly snackBarService: SnackBarService,
    private translate: TranslateService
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
    this.usersService.getUsers().subscribe({
      next: (res) => {
        this.users = res
        this.loading = false
      },
      error: (err) => {
        this.loading = false
        this.snackbar(this.translate.instant('users.feedback.loadError'), Level.ERROR)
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
    if (this.search != '') {
      const search = this.search.toLowerCase()
      result = result.filter(
        (user) =>
          user.username?.toLowerCase().includes(search) ||
          user.email?.toLowerCase().includes(search) ||
          user.id?.toString().toLowerCase().includes(search)
      )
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
    this.usersService.deleteUser(user.id).subscribe({
      next: () => {
        this.fetchUsers()
        this.snackbar(
          this.translate.instant('users.feedback.deleteSuccess', { username: user.username }),
          Level.SUCCESS
        )
      },
      error: (err) => {
        console.error(err)
        this.snackbar(this.translate.instant('users.feedback.deleteError'), Level.ERROR)
      },
    })
  }

  openDeleteDialog(user: User) {
    const dialogRef = this.dialog.open(DialogComponent, {
      data: {
        title: this.translate.instant('users.dialog.delete.title'),
        message: this.translate.instant('users.dialog.delete.message', { username: user.username }),
        confirmText: this.translate.instant('common.actions.delete'),
        cancelText: this.translate.instant('common.actions.cancel'),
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
    this.usersService.resetPassword(user.id).subscribe({
      next: () => {
        this.snackbar(this.translate.instant('users.feedback.resetSuccess', { username: user.username }), Level.SUCCESS)
      },
      error: (err) => {
        console.error(err)
        this.snackbar(this.translate.instant('users.feedback.resetError'), Level.ERROR)
      },
    })
  }

  openResetPasswordDialog(user: User) {
    const dialogRef = this.dialog.open(DialogComponent, {
      data: {
        title: this.translate.instant('users.dialog.resetPassword.title'),
        message: this.translate.instant('users.dialog.resetPassword.message', { username: user.username }),
        confirmText: this.translate.instant('users.dialog.resetPassword.confirm'),
        cancelText: this.translate.instant('common.actions.cancel'),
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
