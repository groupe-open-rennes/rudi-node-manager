import { Component, EventEmitter, Input, Output } from '@angular/core'
import { ButtonComponent } from '@/app/shared/components/button/button.component'
import { FormsModule } from '@angular/forms'
import { TranslateModule } from '@ngx-translate/core'

@Component({
  selector: 'app-form-input',
  standalone: true,
  imports: [ButtonComponent, FormsModule, TranslateModule],
  templateUrl: './form-input.component.html',
  styleUrl: './form-input.component.scss',
})
export class FormInputComponent {
  hidePassword: boolean = true

  @Input() model: string = ''
  @Output() modelChange = new EventEmitter<string>()

  @Input() label: string | null = null
  @Input() type: 'text' | 'email' | 'password' = 'text'
  @Input() name!: string
  @Input() placeholder?: string
  @Input() autocomplete?: string
  @Input() errorMessage?: string

  onModelChange(value: string) {
    this.model = value
    this.modelChange.emit(value)
  }

  get finalType(): string {
    if (this.type === 'password') {
      return this.hidePassword ? 'password' : 'text'
    }
    return this.type
  }

  get classContainer(): string {
    if (this.type === 'password') {
      return 'input-password'
    }
    return 'input-text'
  }
}
