import { Component } from '@angular/core'
import { Licence } from '@/app/core/models/licence.type'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { SnackBarService } from '@/app/core/services/snackbar.service'
import { MatDialog } from '@angular/material/dialog'
import { Level } from '@/app/shared/components/notification-template/notification-template.component'
import { LicencesService } from '@/app/core/services/licences.service'
import { MatIconModule } from '@angular/material/icon'
import { FormsModule } from '@angular/forms'

@Component({
  selector: 'app-licences',
  imports: [MatIconModule, TranslateModule, FormsModule],
  templateUrl: './licences.component.html',
  styleUrl: './licences.component.scss',
})
export class LicencesComponent {
  licences: Licence[] = []
  loading: boolean = false
  sortField: 'concept_id' | 'concept_code' = 'concept_id'
  sortDirection: 'asc' | 'desc' = 'asc'
  search = ''

  constructor(
    private licencesService: LicencesService,
    private dialog: MatDialog,
    private readonly snackBarService: SnackBarService,
    private translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.fetchLicences()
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

  // Fetch & Sort Licences
  fetchLicences() {
    this.loading = true
    this.licencesService.getLicences().subscribe({
      next: (res) => {
        this.licences = res
        this.loading = false
      },
      error: (err) => {
        this.loading = false
        this.snackbar(this.translate.instant('licences.feedback.loadError'), Level.ERROR)
        console.error(err)
      },
    })
  }

  sortLicences(field: 'concept_id' | 'concept_code') {
    if (this.sortField === field) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc'
    } else {
      this.sortField = field
      this.sortDirection = 'asc'
    }
  }

  get filteredSortedLicences(): Licence[] {
    let result = this.licences
    if (this.search != '') {
      const search = this.search.toLowerCase()
      result = result.filter(
        (licence) =>
          licence.concept_code?.toLowerCase().includes(search) || licence.concept_id?.toLowerCase().includes(search)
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
}
