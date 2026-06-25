import { Component, EventEmitter, Input, Output } from '@angular/core'
import { MatIcon } from '@angular/material/icon'
import { TranslateModule } from '@ngx-translate/core'
import { ButtonComponent } from '@/app/shared/components/button/button.component'
import { FileSizePipe } from '@/app/shared/pipes/file-size.pipe'

@Component({
  selector: 'app-file',
  imports: [MatIcon, TranslateModule, ButtonComponent, FileSizePipe],
  templateUrl: './file.component.html',
  styleUrl: './file.component.scss',
})
export class FileComponent {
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
    const valid = this.maxFileSize === null ? newFiles : newFiles.filter((f) => f.size <= (this.maxFileSize as number))
    this.valueChange.emit([...this.files, ...valid])
  }

  removeFile(raw: unknown): void {
    this.valueChange.emit(this.files.filter((f) => f !== raw))
  }
}
