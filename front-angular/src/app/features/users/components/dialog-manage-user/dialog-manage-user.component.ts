import { Component, Inject } from '@angular/core'
import { ConfirmDialogData, DialogComponent } from '@/app/shared/components/dialog/dialog.component'
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog'
import { FormsModule } from '@angular/forms'
import { FormInputComponent } from '@/app/shared/components/form/input/input.component'
import { ASSIGNABLE_ROLES, Role, User } from '@/app/core/models/user.type'
import { SnackBarService } from '@/app/core/services/snackbar.service'
import { Level } from '@/app/shared/components/notification-template/notification-template.component'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { UsersService } from '@/app/core/services/users.service'
import { SelectComponent, SelectOption } from '@/app/shared/components/form/select/select.component'

type Mode = 'add' | 'edit'

@Component({
  selector: 'app-dialog-manage-user',
  imports: [DialogComponent, FormsModule, FormInputComponent, TranslateModule, SelectComponent],
  templateUrl: './dialog-manage-user.component.html',
  styleUrl: './dialog-manage-user.component.scss',
})
export class DialogManageUserComponent {
  username: string = ''
  email: string = ''
  roles: Role[] = []
  dialogData!: ConfirmDialogData

  readonly availableRoles: Role[] = ASSIGNABLE_ROLES

  constructor(
    private dialogRef: MatDialogRef<DialogManageUserComponent, boolean>,
    @Inject(MAT_DIALOG_DATA) public data: { user?: User; mode: Mode },
    private usersService: UsersService,
    private readonly snackBarService: SnackBarService,
    private translate: TranslateService
  ) {
    if (this.data.mode === 'edit' && this.data.user) {
      this.username = this.data.user.username
      this.email = this.data.user.email
      this.roles = this.data.user.roles ?? []
    }

    this.dialogData = {
      title: this.translate.instant(
        this.data.mode === 'edit' ? 'users.dialog.manage.titleEdit' : 'users.dialog.manage.titleAdd'
      ),
      confirmText: this.translate.instant('common.actions.save'),
      cancelText: this.translate.instant('common.actions.cancel'),
      isDanger: false,
    }
  }

  snackbar(message: string, level: Level): void {
    this.snackBarService.openSnackBar({ message, level }, 3000)
  }

  handleConfirm() {
    const newUser = {
      id: this.data.user?.id,
      username: this.username,
      email: this.email,
      roles: this.roles,
    }

    const request =
      this.data.mode === 'edit' ? this.usersService.updateUser(newUser as User) : this.usersService.createUser(newUser)

    request.subscribe({
      next: () => {
        const key = this.data.mode === 'edit' ? 'users.feedback.saveSuccessEdited' : 'users.feedback.saveSuccessCreated'
        this.snackbar(this.translate.instant(key, { username: newUser.username }), Level.SUCCESS)
        this.dialogRef.close(true)
      },
      error: (err) => {
        console.error(err)
        this.snackbar(this.translate.instant('users.feedback.saveError'), Level.ERROR)
      },
    })
  }

  handleCancel() {
    this.dialogRef.close(false)
  }

  get roleOptions(): SelectOption[] {
    return this.availableRoles.map((role) => ({
      value: this.translate.instant(`users.roles.${role.toLowerCase()}.name`),
      label: this.translate.instant(`users.roles.${role.toLowerCase()}.name`),
      description: this.translate.instant(`users.roles.${role.toLowerCase()}.description`),
    }))
  }

  get rolesModel(): string[] {
    return this.roles as string[]
  }

  onRolesChange(value: string[]) {
    this.roles = value as Role[]
  }
}
