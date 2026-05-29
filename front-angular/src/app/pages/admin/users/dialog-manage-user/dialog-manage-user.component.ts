import { Component, Inject } from '@angular/core'
import { ConfirmDialogData, DialogComponent } from '@/app/shared/components/dialog/dialog.component'
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog'
import { FormsModule } from '@angular/forms'
import { FormInputComponent } from '@/app/shared/components/form-input/form-input.component'
import { Role, User } from '@/app/core/auth/user.service'
import { MatLabel, MatFormField } from '@angular/material/form-field'
import { MatOptionModule } from '@angular/material/core'
import { MatSelectModule } from '@angular/material/select'
import { SnackBarService } from '@/app/core/services/snackbar.service'
import { Level } from '@/app/shared/components/notification-template/notification-template.component'
import { HttpClient } from '@angular/common/http'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { LowerCasePipe } from '@angular/common'

type Mode = 'add' | 'edit'

@Component({
  selector: 'app-dialog-manage-user',
  imports: [
    DialogComponent,
    FormsModule,
    FormInputComponent,
    MatLabel,
    MatFormField,
    MatOptionModule,
    MatSelectModule,
    TranslateModule,
    LowerCasePipe,
  ],
  templateUrl: './dialog-manage-user.component.html',
  styleUrl: './dialog-manage-user.component.scss',
})
export class DialogManageUserComponent {
  username: string = ''
  email: string = ''
  roles: Role[] = []
  dialogData!: ConfirmDialogData

  readonly availableRoles: Role[] = Object.values(Role) as Role[]

  constructor(
    private dialogRef: MatDialogRef<DialogManageUserComponent, boolean>,
    @Inject(MAT_DIALOG_DATA) public data: { user?: User; mode: Mode },
    private http: HttpClient,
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
      this.data.mode === 'edit'
        ? this.http.put('/manager/api/secu/users', newUser, { withCredentials: true })
        : this.http.post('/manager/api/secu/users', newUser, { withCredentials: true })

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
}
