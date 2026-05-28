import { Component, Inject } from '@angular/core'
import { ConfirmDialogData, DialogComponent } from '../../../../shared/dialog/dialog.component'
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog'
import { FormsModule } from '@angular/forms'
import { FormInputComponent } from '../../../../shared/form-input/form-input.component'
import { Role, RoleDescription, User } from '../../../../core/auth/user.service'
import { MatLabel, MatFormField } from '@angular/material/form-field'
import { MatOptionModule } from '@angular/material/core'
import { MatSelectModule } from '@angular/material/select'
import { SnackBarService } from '../../../../core/services/snackbar.service'
import { Level } from '../../../../shared/notification-template/notification-template.component'
import { HttpClient } from '@angular/common/http'

type Mode = 'add' | 'edit'

@Component({
  selector: 'app-dialog-manage-user',
  imports: [DialogComponent, FormsModule, FormInputComponent, MatLabel, MatFormField, MatOptionModule, MatSelectModule],
  templateUrl: './dialog-manage-user.component.html',
  styleUrl: './dialog-manage-user.component.scss',
})
export class DialogManageUserComponent {
  username: string = ''
  email: string = ''
  roles: Role[] = []
  dialogData!: ConfirmDialogData

  readonly availableRoles: Role[] = Object.values(Role) as Role[]
  readonly RoleDescription = RoleDescription

  constructor(
    private dialogRef: MatDialogRef<DialogManageUserComponent, boolean>,
    @Inject(MAT_DIALOG_DATA) public data: { user?: User; mode: Mode },
    private http: HttpClient,
    private readonly snackBarService: SnackBarService
  ) {
    if (this.data.mode === 'edit' && this.data.user) {
      this.username = this.data.user.username
      this.email = this.data.user.email
      this.roles = this.data.user.roles ?? []
    }

    this.dialogData = {
      title: this.data.mode === 'edit' ? "Modifier l'utilisateur" : 'Ajouter un utilisateur',
      confirmText: 'Enregistrer',
      cancelText: 'Annuler',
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
        ? this.http.put('/api/secu/users', newUser, { withCredentials: true })
        : this.http.post('/api/secu/users', newUser, { withCredentials: true })

    request.subscribe({
      next: () => {
        const message =
          this.data.mode === 'edit'
            ? `Utilisateur "${newUser.username}" modifié.`
            : `Utilisateur "${newUser.username}" créé.`
        this.snackbar(message, Level.SUCCESS)
        this.dialogRef.close(true)
      },
      error: (err) => {
        console.error(err)
        this.snackbar("Erreur lors de l'opération.", Level.ERROR)
      },
    })
  }

  handleCancel() {
    this.dialogRef.close(false)
  }
}
