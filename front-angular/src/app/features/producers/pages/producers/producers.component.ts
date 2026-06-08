import { LinkedProducerStatus, OrganizationStatus, Organization } from '@/app/core/models/organization.type'
import { OrganizationsService } from '@/app/core/services/organizations.service'
import { SnackBarService } from '@/app/core/services/snackbar.service'
import { Level } from '@/app/shared/components/notification-template/notification-template.component'
import { Component } from '@angular/core'
import { MatDialog } from '@angular/material/dialog'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { MatIconModule } from '@angular/material/icon'
import { ButtonComponent } from '@/app/shared/components/button/button.component'
import { DialogComponent } from '@/app/shared/components/dialog/dialog.component'
import { FormsModule } from '@angular/forms'
import {
  DialogManageOrganizationComponent,
  ManageOrganizationDialogData,
} from '../../components/dialog-manage-organization/dialog-manage-organization.component'
import { DialogShowOrganizationComponent } from '../../components/dialog-show-organization/dialog-show-organization.component'
import { ConfService } from '@/app/core/services/conf.service'

@Component({
  selector: 'app-producers',
  imports: [MatIconModule, ButtonComponent, TranslateModule, FormsModule],
  templateUrl: './producers.component.html',
  styleUrl: './producers.component.scss',
})
export class ProducersComponent {
  readonly OrganizationStatus = OrganizationStatus
  readonly LinkedProducerStatus = LinkedProducerStatus
  organization: Organization[] = []
  loading: boolean = false
  sortField: 'organization_id' | 'organization_name' = 'organization_id'
  sortDirection: 'asc' | 'desc' = 'asc'
  search = ''

  constructor(
    private organizationsService: OrganizationsService,
    private dialog: MatDialog,
    private readonly snackBarService: SnackBarService,
    private translate: TranslateService,
    protected readonly confService: ConfService
  ) {}

  ngOnInit(): void {
    this.fetchOrganization()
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

  // Fetch & Sort Organization
  fetchOrganization() {
    this.loading = true
    this.organizationsService.getOrganizations().subscribe({
      next: (res) => {
        this.organization = res
        this.loading = false
      },
      error: (err) => {
        this.loading = false
        this.snackbar(this.translate.instant('organizations.feedback.loadError'), Level.ERROR)
        console.error(err)
      },
    })
  }

  sortOrganizations(field: 'organization_id' | 'organization_name') {
    if (this.sortField === field) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc'
    } else {
      this.sortField = field
      this.sortDirection = 'asc'
    }
  }

  get filteredSortedOrganizations(): Organization[] {
    let result = this.organization
    if (this.search != '') {
      const search = this.search.toLowerCase()
      result = result.filter(
        (org) =>
          org.organization_name?.toLowerCase().includes(search) || org.organization_id?.toLowerCase().includes(search)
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

  // Delete Organization
  deleteOrganization(organization: Organization): void {
    this.organizationsService.deleteOrganization(organization.organization_id).subscribe({
      next: () => {
        this.fetchOrganization()
        this.snackbar(
          this.translate.instant('organizations.feedback.deleteSuccess', {
            organizationName: organization.organization_name,
          }),
          Level.SUCCESS
        )
      },
      error: (err) => {
        console.error(err)
        this.snackbar(this.translate.instant('organizations.feedback.deleteError'), Level.ERROR)
      },
    })
  }

  openDeleteDialog(organization: Organization) {
    const dialogRef = this.dialog.open(DialogComponent, {
      data: {
        title: this.translate.instant('organizations.dialog.delete.title'),
        message: this.translate.instant('organizations.dialog.delete.message', {
          organizationName: organization.organization_name,
        }),
        confirmText: this.translate.instant('common.actions.delete'),
        cancelText: this.translate.instant('common.actions.cancel'),
        isDanger: true,
      },
    })

    dialogRef.afterClosed().subscribe((runAction: boolean) => {
      if (runAction) {
        this.deleteOrganization(organization)
      }
    })
  }

  // Open Organization
  openOrganizationDialog(organization: Organization) {
    this.dialog.open(DialogShowOrganizationComponent, {
      ariaLabel: organization.organization_name,
      data: {
        organization,
        edit: this.openEditOrganizationDialog.bind(this),
        delete: this.openDeleteDialog.bind(this),
        attach: this.openAttachDialog.bind(this),
        detach: this.openDetachDialog.bind(this),
      },
    })
  }

  // Edit Organization
  openEditOrganizationDialog(organization: Organization) {
    const dialogRef = this.dialog.open(DialogManageOrganizationComponent, {
      data: { organization, mode: 'edit' } as ManageOrganizationDialogData,
    })

    dialogRef.afterClosed().subscribe((runAction: boolean) => {
      if (runAction) {
        this.fetchOrganization()
      }
    })
  }

  // Add Organization
  openAddOrganizationDialog() {
    const dialogRef = this.dialog.open(DialogManageOrganizationComponent, {
      data: { mode: 'add' } as ManageOrganizationDialogData,
    })

    dialogRef.afterClosed().subscribe((runAction: boolean) => {
      if (runAction) {
        this.fetchOrganization()
      }
    })
  }

  // Attach Organization
  attachOrganization(organization: Organization): void {
    this.organizationsService.attachOrganization(organization.organization_id).subscribe({
      next: () => {
        this.fetchOrganization()
        this.snackbar(
          this.translate.instant('organizations.feedback.attachSuccess', {
            organizationName: organization.organization_name,
          }),
          Level.SUCCESS
        )
      },
      error: (err) => {
        console.error(err)
        this.snackbar(
          this.translate.instant('organizations.feedback.attachError', {
            organizationName: organization.organization_name,
          }),
          Level.ERROR
        )
      },
    })
  }

  openAttachDialog(organization: Organization) {
    const dialogRef = this.dialog.open(DialogComponent, {
      data: {
        title: this.translate.instant('organizations.dialog.attach.title'),
        message: this.translate.instant('organizations.dialog.attach.message', {
          organizationName: organization.organization_name,
        }),
        confirmText: this.translate.instant('common.actions.confirm'),
        cancelText: this.translate.instant('common.actions.cancel'),
        isDanger: false,
      },
    })

    dialogRef.afterClosed().subscribe((runAction: boolean) => {
      if (runAction) {
        this.attachOrganization(organization)
      }
    })
  }

  // Detach Organization
  detachOrganization(organization: Organization): void {
    this.organizationsService.detachOrganization(organization.organization_id).subscribe({
      next: () => {
        this.fetchOrganization()
        this.snackbar(
          this.translate.instant('organizations.feedback.detachSuccess', {
            organizationName: organization.organization_name,
          }),
          Level.SUCCESS
        )
      },
      error: (err) => {
        console.error(err)
        this.snackbar(
          this.translate.instant('organizations.feedback.detachError', {
            organizationName: organization.organization_name,
          }),
          Level.ERROR
        )
      },
    })
  }

  openDetachDialog(organization: Organization) {
    const dialogRef = this.dialog.open(DialogComponent, {
      data: {
        title: this.translate.instant('organizations.dialog.detach.title'),
        message: this.translate.instant('organizations.dialog.detach.message', {
          organizationName: organization.organization_name,
        }),
        confirmText: this.translate.instant('common.actions.confirm'),
        cancelText: this.translate.instant('common.actions.cancel'),
        isDanger: false,
      },
    })

    dialogRef.afterClosed().subscribe((runAction: boolean) => {
      if (runAction) {
        this.detachOrganization(organization)
      }
    })
  }
}
