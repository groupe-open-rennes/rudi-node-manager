import { Component, EventEmitter, Input, isDevMode, OnInit, Output } from '@angular/core'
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
export class ButtonComponent implements OnInit {
  constructor(private router: Router) {}

  @Input() text?: string
  @Input() icon?: string
  @Input() ariaLabel?: string
  @Input() variant: 'primary' | 'secondary' | 'outline' | 'header' | 'danger' = 'primary'
  @Input() type: 'button' | 'submit' = 'button'
  @Input() size: 's' | 'm' | 'l' = 'm'

  @Input() route?: string

  @Output() clicked = new EventEmitter<void>()

  ngOnInit(): void {
    if (isDevMode() && this.icon && !this.text && !this.ariaLabel) {
      console.error(
        `[RGAA 11.9] <app-button> avec icon="${this.icon}" n'a ni "text" ni "ariaLabel". ` +
          `Un bouton icône-seule doit avoir un ariaLabel pour être accessible.`
      )
    }
  }

  onClick() {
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
