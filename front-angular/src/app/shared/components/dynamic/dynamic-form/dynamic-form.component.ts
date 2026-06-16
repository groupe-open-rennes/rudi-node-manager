import { DynamicFieldDesc, DynamicFormDesc } from '@/app/core/models/dynamicForm.model'
import { DynamicEnumService } from '@/app/core/services/dynamic-enum.service'
import { DialogComponent } from '@/app/shared/components/dialog/dialog.component'
import { Component, EventEmitter, inject, Input, OnInit, Output } from '@angular/core'
import { MatDialog } from '@angular/material/dialog'
import { MatIcon } from '@angular/material/icon'
import { MatFormFieldModule } from '@angular/material/form-field'
import { MatSelectModule } from '@angular/material/select'
import { TranslateModule } from '@ngx-translate/core'
import { DynamicFieldComponent } from '../dynamic-field/dynamic-field.component'
import { ButtonComponent } from '../../button/button.component'

@Component({
  selector: 'app-dynamic-form',
  imports: [MatIcon, MatFormFieldModule, MatSelectModule, TranslateModule, DynamicFieldComponent, ButtonComponent],
  templateUrl: './dynamic-form.component.html',
  styleUrl: './dynamic-form.component.scss',
})
export class DynamicFormComponent implements OnInit {
  private readonly enumService = inject(DynamicEnumService)
  private readonly dialog = inject(MatDialog)

  @Input({ required: true }) form!: DynamicFormDesc
  @Input() loading: boolean = false
  @Input({ required: true }) onSubmit!: (values: Record<string, unknown>) => void
  @Input() formValues: Record<string, unknown> = {}
  @Output() formValuesChange = new EventEmitter<Record<string, unknown>>()
  @Input() displayTransform?: (values: Record<string, unknown>) => unknown
  collapsedSections = new Set<string>()
  fieldOptions: Record<string, { value: string; label: string }[]> = {}
  fieldFilter: 'all' | 'editable' | 'required' = 'editable'

  ngOnInit(): void {
    this.enumService.loadOptions(this.form).subscribe((optionsMap) => {
      const result: Record<string, { value: string; label: string }[]> = {}
      for (const [fieldName, options] of optionsMap) {
        result[fieldName] = options
      }
      this.fieldOptions = result
    })
  }

  setFieldValue(name: string, value: unknown): void {
    this.formValues = { ...this.formValues, [name]: value }
    this.formValuesChange.emit(this.formValues)
  }

  submitForm(): void {
    this.onSubmit(this.formValues)
  }

  reloadPage(): void {
    window.location.reload()
  }

  displayFormData(): void {
    const data = this.displayTransform ? this.displayTransform(this.formValues) : this.formValues
    this.dialog.open(DialogComponent, {
      data: {
        title: 'Données du formulaire',
        message: JSON.stringify(data, null, 2),
        cancelText: 'Fermer',
        isDanger: false,
        isJson: true,
      },
    })
  }

  isFieldVisible(field: DynamicFieldDesc): boolean {
    if (this.fieldFilter === 'editable') return !field.readOnly
    if (this.fieldFilter === 'required') return field.validators.some((v) => v.type === 'REQUIRED')
    return true
  }

  // Collapse
  collapseSection(name: string): void {
    if (this.collapsedSections.has(name)) {
      this.collapsedSections.delete(name)
    } else {
      this.collapsedSections.add(name)
    }
  }

  isSectionCollapsed(name: string): boolean {
    return this.collapsedSections.has(name)
  }

  get totalFieldCount(): number {
    return this.form.sections.reduce((sum, s) => sum + s.fields.length, 0)
  }

  get editableFieldCount(): number {
    return this.form.sections.reduce((sum, s) => sum + s.fields.filter((f) => !f.readOnly).length, 0)
  }

  get requiredFieldCount(): number {
    return this.form.sections.reduce(
      (sum, s) => sum + s.fields.filter((f) => f.validators.some((v) => v.type === 'REQUIRED')).length,
      0
    )
  }
}
