import { Component, EventEmitter, Input, Output } from '@angular/core'
import { Router } from '@angular/router'
import { MatIconModule } from '@angular/material/icon'
import { NgClass } from '@angular/common'

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [MatIconModule, NgClass],
  templateUrl: './button.component.html',
  styleUrl: './button.component.scss',
})
export class ButtonComponent {
  constructor(private router: Router) {}

  @Input() text?: string
  @Input() icon?: string
  @Input() ariaLabel?: string

  @Input() variant: 'primary' | 'secondary' | 'outline' | 'header' | 'danger' = 'primary'
  @Input() type: 'button' | 'submit' = 'button'
  @Input() size: 's' | 'm' | 'l' = 'm'
  @Input() disabled: boolean = false

  @Input() route?: string

  @Output() clicked = new EventEmitter<void>()

  onClick() {
    if (this.disabled) return
    if (this.route) {
      this.router.navigate([this.route])
    } else {
      this.clicked.emit()
    }
  }

  get classes(): string[] {
    return ['btn', `btn-${this.variant}`, `btn-${this.size}`, `btn-${this.text ? 'text' : 'icon'}`]
  }
}
