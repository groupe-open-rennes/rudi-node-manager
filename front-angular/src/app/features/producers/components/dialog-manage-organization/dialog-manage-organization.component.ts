import { Component, Inject, inject, OnInit, ViewChild } from '@angular/core'
import { ConfirmDialogData, DialogComponent } from '@/app/shared/components/dialog/dialog.component'
import { FormInputComponent } from '@/app/shared/components/form/input/input.component'
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog'
import { Organization } from '@/app/core/models/organization.type'
import { OrganizationImageUploadError, OrganizationsStore } from '@/app/core/stores/organizations.store'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { SnackBarService } from '@/app/core/services/snackbar.service'
import { Level } from '@/app/shared/components/notification-template/notification-template.component'
import { TextareaComponent } from '@/app/shared/components/form/textarea/textarea.component'
import { FormsModule, NgForm } from '@angular/forms'
import { HttpErrorResponse } from '@angular/common/http'
import { v4 as uuidv4 } from 'uuid'
import { ConfService } from '@/app/core/services/conf.service'
import { ImageUploadComponent } from '@/app/shared/components/form/image-upload/image-upload.component'

type Mode = 'add' | 'edit'

export interface ManageOrganizationDialogData {
  organization?: Organization
  mode: Mode
}

@Component({
  selector: 'app-dialog-manage-organization',
  standalone: true,
  imports: [
    DialogComponent,
    FormInputComponent,
    TranslateModule,
    TextareaComponent,
    FormsModule,
    ImageUploadComponent,
  ],
  providers: [OrganizationsStore],
  templateUrl: './dialog-manage-organization.component.html',
  styleUrl: './dialog-manage-organization.component.scss',
})
export class DialogManageOrganizationComponent implements OnInit {
  protected readonly store = inject(OrganizationsStore)

  @ViewChild('organizationForm') organizationForm!: NgForm

  organization_id: string = ''
  organization_name: string = ''
  organization_caption: string = ''
  organization_summary: string = ''
  organization_address: string = ''
  organizationImage: File | null = null
  organization_url: string = ''
  organization_email: string = ''
  organization_phone: string = ''
  dialogData!: ConfirmDialogData

  ngOnInit() {
    if (this.data.mode === 'add' && !this.organization_id) {
      this.organization_id = uuidv4()
    }
  }

  constructor(
    private readonly dialogRef: MatDialogRef<DialogManageOrganizationComponent, boolean>,
    @Inject(MAT_DIALOG_DATA) public data: ManageOrganizationDialogData,
    private readonly snackBarService: SnackBarService,
    private readonly translate: TranslateService,
    protected readonly confService: ConfService
  ) {
    if (this.data.mode === 'edit' && this.data.organization) {
      this.organization_id = this.data.organization.organization_id
      this.organization_name = this.data.organization.organization_name
      this.organization_caption = this.data.organization.organization_caption ?? ''
      this.organization_summary = this.data.organization.organization_summary ?? ''
      this.organization_address = this.data.organization.organization_address ?? ''
      this.organization_url = this.data.organization.organization_url ?? ''
      this.organization_email = this.data.organization.organization_email ?? ''
      this.organization_phone = this.data.organization.organization_phone ?? ''
    }

    this.dialogData = {
      title: this.translate.instant(
        this.data.mode === 'edit' ? 'organizations.dialog.manage.titleEdit' : 'organizations.dialog.manage.titleAdd'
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
    if (this.organizationForm.invalid) {
      this.organizationForm.form.markAllAsTouched()
      return
    }

    const newOrganization: Organization = {
      organization_id: this.organization_id,
      organization_name: this.organization_name,
      organization_caption: this.organization_caption,
      organization_summary: this.organization_summary,
      organization_address: this.organization_address,
      ...(this.confService.isPortalConnected() && {
        organization_url: this.organization_url || undefined,
        organization_email: this.organization_email || undefined,
        organization_phone: this.organization_phone || undefined,
      }),
    }

    const request =
      this.data.mode === 'edit'
        ? this.store.updateOrganization(newOrganization)
        : this.store.createOrganization( newOrganization, this.confService.isPortalConnected() ? this.organizationImage : null)

    request.subscribe({
      next: () => {
        const key =
          this.data.mode === 'edit'
            ? 'organizations.feedback.saveSuccessEdited'
            : 'organizations.feedback.saveSuccessCreated'
        this.snackbar(
          this.translate.instant(key, { organizationName: newOrganization.organization_name }),
          Level.SUCCESS
        )
        this.dialogRef.close(true)
      },
      error: (err) => {
        console.error(err)
        this.snackbar(this.getErrorMessage(err), Level.ERROR)
      },
    })
  }

  private getErrorMessage(err: unknown): string {
    if (err instanceof OrganizationImageUploadError) {
      const reason = (err.cause as HttpErrorResponse)?.error?.message
      return reason
        ? this.translate.instant('organizations.feedback.imageUploadErrorWithReason', { reason })
        : this.translate.instant('organizations.feedback.imageUploadError')
    }
    return this.translate.instant(this.getErrorKey(err))
  }

  private getErrorKey(err: unknown): string {
    return 'organizations.feedback.saveError'
  }

  handleCancel() {
    this.dialogRef.close(false)
  }
}
