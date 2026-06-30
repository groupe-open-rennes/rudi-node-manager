import { Contact } from '@/app/core/models/contact.type'
import { SnackBarService } from '@/app/core/services/snackbar.service'
import { ContactsStore } from '@/app/core/stores/contacts.store'
import { ConfirmDialogData, DialogComponent } from '@/app/shared/components/dialog/dialog.component'
import { FormInputComponent } from '@/app/shared/components/form/input/input.component'
import { SelectComponent } from '@/app/shared/components/form/select/select.component'
import { Level } from '@/app/shared/components/notification-template/notification-template.component'
import { Component, Inject, inject } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog'
import { TranslateModule, TranslateService } from '@ngx-translate/core'

type Mode = 'add' | 'edit'

@Component({
  selector: 'app-dialog-manage-contact',
  imports: [DialogComponent, FormsModule, FormInputComponent, TranslateModule, SelectComponent],
  providers: [ContactsStore],
  templateUrl: './dialog-manage-contact.component.html',
  styleUrl: './dialog-manage-contact.component.scss',
})
export class DialogManageContactComponent {
  protected readonly store = inject(ContactsStore)

  name: string = ''
  email: string = ''
  dialogData!: ConfirmDialogData

  constructor(
    private readonly dialogRef: MatDialogRef<DialogManageContactComponent, boolean>,
    @Inject(MAT_DIALOG_DATA) public data: { contact?: Contact; mode: Mode },
    private readonly snackBarService: SnackBarService,
    private readonly translate: TranslateService
  ) {
    if (this.data.mode === 'edit' && this.data.contact) {
      this.name = this.data.contact.contact_name
      this.email = this.data.contact.email
    }

    this.dialogData = {
      title: this.translate.instant(
        this.data.mode === 'edit' ? 'contacts.dialog.manage.titleEdit' : 'contacts.dialog.manage.titleAdd'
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
    const newContact = {
      contact_id: this.data.contact?.contact_id ?? crypto.randomUUID(),
      contact_name: this.name,
      email: this.email,
    }

    const request =
      this.data.mode === 'edit' ? this.store.updateContact(newContact as Contact) : this.store.createContact(newContact)

    request.subscribe({
      next: () => {
        const key =
          this.data.mode === 'edit' ? 'contacts.feedback.saveSuccessEdited' : 'contacts.feedback.saveSuccessCreated'
        this.snackbar(this.translate.instant(key, { contact_name: newContact.contact_name }), Level.SUCCESS)
        this.dialogRef.close(true)
      },
      error: (err) => {
        console.error(err)
        this.snackbar(this.translate.instant('contacts.feedback.saveError'), Level.ERROR)
      },
    })
  }

  handleCancel() {
    this.dialogRef.close(false)
  }
}
