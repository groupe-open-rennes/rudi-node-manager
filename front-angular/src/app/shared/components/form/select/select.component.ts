import { Component, EventEmitter, Input, Output } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { MatFormFieldModule } from '@angular/material/form-field'
import { MatSelectModule } from '@angular/material/select'
import { TranslateModule } from '@ngx-translate/core'

export interface SelectOption {
  value: string
  label: string
  description?: string
}

@Component({
  selector: 'app-select',
  standalone: true,
  imports: [FormsModule, MatFormFieldModule, MatSelectModule, TranslateModule],
  templateUrl: './select.component.html',
  styleUrl: './select.component.scss',
})
export class SelectComponent {
  @Input() model: string[] = []
  @Output() modelChange = new EventEmitter<string[]>()

  @Input() label: string | null = null
  @Input() placeholder: string = ''
  @Input() options: SelectOption[] = []
  @Input() required: boolean = false

  onModelChange(value: string[]) {
    this.model = value
    this.modelChange.emit(value)
  }

  get triggerText(): string {
    if (!this.model.length) return ''
    return this.model.map((val) => this.options.find((o) => o.value === val)?.label ?? val).join(', ')
  }
}
