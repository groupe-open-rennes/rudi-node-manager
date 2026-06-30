import { Component, EventEmitter, inject, Input, Output } from '@angular/core'
import { MatIcon } from '@angular/material/icon'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { ButtonComponent } from '@/app/shared/components/button/button.component'
import { FileSizePipe } from '@/app/shared/pipes/file-size.pipe'
import { SnackBarService } from '@/app/core/services/snackbar.service'

@Component({
  selector: 'app-file',
  imports: [MatIcon, TranslateModule, ButtonComponent, FileSizePipe],
  templateUrl: './file.component.html',
  styleUrl: './file.component.scss',
})
export class FileComponent {
  private readonly snackBarService = inject(SnackBarService)
  private readonly translateService = inject(TranslateService)
  @Input() files: unknown[] = []
  @Input() readOnly = false
  @Input() multi = false
  @Input() required = false
  @Input() fieldName = ''
  @Input() maxFileSize: number | null = null
  @Output() valueChange = new EventEmitter<unknown[]>()

  get fileDisplayItems(): { name: string; size: number; raw: unknown }[] {
    return this.files.map((item) => {
      if (item instanceof File) return { name: item.name, size: item.size, raw: item }
      const v = item as Record<string, unknown>
      return { name: (v['media_name'] as string | undefined) ?? '', size: Number(v['file_size'] ?? 0), raw: item }
    })
  }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement
    const newFiles = Array.from(input.files ?? [])
    input.value = ''
    const max = this.maxFileSize
    if (max !== null) {
      const tooLarge = newFiles.filter((f) => f.size > max)
      if (tooLarge.length > 0) {
        const message = this.translateService.instant('dynamicForm.validator.fileTooLarge', {
          max: new FileSizePipe().transform(max),
        })
        this.snackBarService.add(message)
      }
    }
    const valid = max === null ? newFiles : newFiles.filter((f) => f.size <= max)
    this.valueChange.emit([...this.files, ...valid])
  }

  removeFile(raw: unknown): void {
    this.valueChange.emit(this.files.filter((f) => f !== raw))
  }
}
