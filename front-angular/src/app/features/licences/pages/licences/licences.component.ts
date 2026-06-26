import { Component, inject, OnInit } from '@angular/core'
import { Licence } from '@/app/core/models/licence.type'
import { TranslateModule } from '@ngx-translate/core'
import { LicencesStore } from '@/app/core/stores/licences.store'
import { MatIconModule } from '@angular/material/icon'
import { FormsModule } from '@angular/forms'

@Component({
  selector: 'app-licences',
  imports: [MatIconModule, TranslateModule, FormsModule],
  providers: [LicencesStore],
  templateUrl: './licences.component.html',
  styleUrl: './licences.component.scss',
})
export class LicencesComponent implements OnInit {
  protected readonly store = inject(LicencesStore)

  sortField: 'concept_id' | 'concept_code' | 'name' = 'concept_id'
  sortDirection: 'asc' | 'desc' = 'asc'
  search = ''

  ngOnInit(): void {
    this.store.fetchLicences()
  }

  get arrowDirection(): string {
    return this.sortDirection === 'asc' ? 'north' : 'south'
  }

  sortLicences(field: 'concept_id' | 'concept_code' | 'name') {
    if (this.sortField === field) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc'
    } else {
      this.sortField = field
      this.sortDirection = 'asc'
    }
  }

  getPrefLabel(licence: Licence): string {
    if (!licence.pref_label?.length) return ''
    return (licence.pref_label.find((l) => l.lang === 'fr') ?? licence.pref_label[0]).text
  }

  get filteredSortedLicences(): Licence[] {
    let result = this.store.licences()
    if (this.search != '') {
      const search = this.search.toLowerCase()
      result = result.filter(
        (licence) =>
          licence.concept_code?.toLowerCase().includes(search) ||
          licence.concept_id?.toLowerCase().includes(search) ||
          this.getPrefLabel(licence).toLowerCase().includes(search)
      )
    }
    return [...result].sort((a, b) => {
      const valueA = (this.sortField === 'name' ? this.getPrefLabel(a) : (a[this.sortField] ?? '')).toLowerCase()
      const valueB = (this.sortField === 'name' ? this.getPrefLabel(b) : (b[this.sortField] ?? '')).toLowerCase()
      if (valueA < valueB) return this.sortDirection === 'asc' ? -1 : 1
      if (valueA > valueB) return this.sortDirection === 'asc' ? 1 : -1
      return 0
    })
  }
}
