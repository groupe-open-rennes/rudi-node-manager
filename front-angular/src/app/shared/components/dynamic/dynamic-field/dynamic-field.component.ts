import {
  DynamicFieldDesc,
  DynamicMediaValue,
  DynamicValidatorDesc,
  DynamicValidatorType,
  MediaValue,
} from '@/app/core/models/dynamicForm.model'
import { Component, EventEmitter, Input, Output } from '@angular/core'
import { FieldBaseDirective } from './field-base.directive'
import { MatIcon } from '@angular/material/icon'
import { MatFormFieldModule } from '@angular/material/form-field'
import { MatSelectModule } from '@angular/material/select'
import { MatTooltipModule } from '@angular/material/tooltip'
import { TranslateModule } from '@ngx-translate/core'
import { ButtonComponent } from '../../button/button.component'
import { CKEditorModule } from '@ckeditor/ckeditor5-angular'
import { CKEditor, ckEditorConfig } from '@/app/core/constantes/CKEDITOR'

@Component({
  selector: 'app-dynamic-field',
  imports: [
    DynamicFieldComponent,
    FieldBaseDirective,
    MatIcon,
    MatFormFieldModule,
    MatSelectModule,
    TranslateModule,
    ButtonComponent,
    MatTooltipModule,
    CKEditorModule,
  ],
  templateUrl: './dynamic-field.component.html',
  styleUrl: './dynamic-field.component.scss',
})
export class DynamicFieldComponent {
  @Input({ required: true }) field!: DynamicFieldDesc
  @Input() value: unknown = ''

  readonly Editor = CKEditor
  readonly editorConfig = ckEditorConfig
  @Input() options: { value: string; label: string }[] = []
  @Input() visible: boolean = true
  @Output() valueChange = new EventEmitter<unknown>()

  isFullWidth(): boolean {
    return (
      this.field.type === 'TEXTAREA' ||
      this.field.type === 'DICTIONARY_TEXTAREA' ||
      this.field.type === 'DICTIONARY_TEXTAREA_RICH' ||
      this.field.type === 'FILE' ||
      this.field.type === 'MEDIA'
    )
  }

  preventDecimal(event: KeyboardEvent): void {
    if (['.', ',', 'e', 'E'].includes(event.key)) event.preventDefault()
  }

  // Validators
  getValidator(type: DynamicValidatorType): DynamicValidatorDesc | null {
    return this.field.validators.find((v) => v.type === type) ?? null
  }

  isRequired(): boolean {
    return this.getValidator('REQUIRED') !== null
  }

  getMinLength(): number | null {
    const v = this.getValidator('MIN_LENGTH')
    return v ? Number(v.value) : null
  }

  getMaxLength(): number | null {
    const v = this.getValidator('MAX_LENGTH')
    return v ? Number(v.value) : null
  }

  getMin(): number | null {
    const v = this.getValidator('MIN')
    return v ? Number(v.value) : null
  }

  getMax(): number | null {
    const v = this.getValidator('MAX')
    return v ? Number(v.value) : null
  }

  isMulti(): boolean {
    return this.getValidator('MULTI') !== null
  }

  getEndpoint(): string | null {
    const v = this.getValidator('ENDPOINT')
    return v ? String(v.value) : null
  }

  getMaxFileSize(): number | null {
    const v = this.getValidator('MAX_FILE_SIZE')
    return v ? Number(v.value) : null
  }

  // Enum
  get enumValue(): string[] {
    if (Array.isArray(this.value)) return this.value as string[]
    if (this.value) return [this.value as string]
    return []
  }

  get enumTriggerText(): string {
    const selected = this.enumValue
    if (!selected.length) return ''
    return selected.map((val) => this.options.find((o) => o.value === val)?.label ?? val).join(', ')
  }

  onEnumChange(selected: string[] | string): void {
    if (this.isMulti()) {
      this.value = selected as string[]
      this.valueChange.emit(selected)
    } else {
      this.value = selected as string
      this.valueChange.emit(selected)
    }
  }

  onBooleanChange(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked
    this.value = checked
    this.valueChange.emit(checked)
  }

  // Dictionary
  activeDictLang: string | null = null

  get dictValue(): { lang: string; text: string }[] {
    return Array.isArray(this.value) ? (this.value as { lang: string; text: string }[]) : []
  }

  get dictLangs(): string[] {
    return this.dictValue.map((e) => e.lang)
  }

  isDictLangSelected(lang: string): boolean {
    return this.dictValue.some((e) => e.lang === lang)
  }

  toggleDictLang(lang: string, selected: boolean): void {
    let updated: { lang: string; text: string }[]
    if (selected) {
      updated = [...this.dictValue, { lang, text: '' }]
      if (!this.activeDictLang) this.activeDictLang = lang
    } else {
      updated = this.dictValue.filter((e) => e.lang !== lang)
      if (this.activeDictLang === lang) this.activeDictLang = updated[0]?.lang ?? null
    }
    this.value = updated
    this.valueChange.emit(updated)
  }

  onDictLangsChange(selected: string[]): void {
    const current = this.dictValue
    const updated = selected.map((lang) => current.find((e) => e.lang === lang) ?? { lang, text: '' })
    if (this.activeDictLang && !selected.includes(this.activeDictLang)) {
      this.activeDictLang = updated[0]?.lang ?? null
    }
    if (!this.activeDictLang && updated.length) this.activeDictLang = updated[0].lang
    this.value = updated
    this.valueChange.emit(updated)
  }

  getDictText(lang: string | null): string {
    if (!lang) return ''
    return this.dictValue.find((e) => e.lang === lang)?.text ?? ''
  }

  onCkReady(editor: { setData: (data: string) => void }, initialText: string): void {
    editor.setData(initialText)
  }

  setDictText(lang: string | null, text: string): void {
    if (!lang) return
    const updated = this.dictValue.map((e) => (e.lang === lang ? { ...e, text } : e))
    this.value = updated
    this.valueChange.emit(updated)
  }

  // File
  get acceptedExtensions(): string {
    return this.options.map((o) => o.label).join(', ')
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} o`
    if (bytes < 1024 * 1024) return `${parseFloat((bytes / 1024).toFixed(1))} Ko`
    if (bytes < 1024 * 1024 * 1024) return `${parseFloat((bytes / (1024 * 1024)).toFixed(1))} Mo`
    return `${parseFloat((bytes / (1024 * 1024 * 1024)).toFixed(1))} Go`
  }

  asFileArray(value: unknown): File[] {
    return Array.isArray(value) ? (value as File[]) : []
  }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement
    const newFiles = Array.from(input.files ?? [])
    input.value = ''
    const maxSize = this.getMaxFileSize()
    const valid = maxSize !== null ? newFiles.filter((f) => f.size <= maxSize) : newFiles
    const updated = [...this.asFileArray(this.value), ...valid]
    this.value = updated
    this.valueChange.emit(updated)
  }

  removeFile(file: File): void {
    const updated = this.asFileArray(this.value).filter((f) => f !== file)
    this.value = updated
    this.valueChange.emit(updated)
  }

  // Media
  private readonly expandedMediaIds = new Set<string>()

  get mediaValues(): MediaValue[] {
    return Array.isArray(this.value) ? (this.value as MediaValue[]) : []
  }

  isMediaExpanded(i: number): boolean {
    return this.expandedMediaIds.has(this.mediaValues[i]?.media_id)
  }

  toggleMedia(i: number, open: boolean): void {
    const id = this.mediaValues[i]?.media_id
    if (id) open ? this.expandedMediaIds.add(id) : this.expandedMediaIds.delete(id)
  }

  mediaSubField(label: string, placeholder?: string): DynamicFieldDesc {
    return {
      type: 'STRING',
      name: 'label',
      label,
      placeholder,
      readOnly: this.field.readOnly,
      validators: [{ type: 'REQUIRED' }],
    }
  }

  isMediaValid(i: number): boolean {
    const entry = this.mediaValues[i]
    if (!entry?.media_name?.trim() || !entry?.connector?.url?.trim()) return false
    return this.getMediaItemsAt(i).every((item) => item.key.trim() && item.value.trim())
  }

  private emitMedia(list: MediaValue[]): void {
    this.value = list
    this.valueChange.emit(list)
  }

  addMedia(): void {
    const conf = this.getValidator('MEDIA_CONFIG')?.value as DynamicMediaValue | undefined
    const entry: MediaValue = {
      media_type: conf?.media_type ?? '',
      media_id: crypto.randomUUID(),
      media_name: '',
      connector: { url: '', interface_contract: conf?.interface_contract ?? '', items: [] },
    }
    this.expandedMediaIds.add(entry.media_id)
    this.emitMedia([...this.mediaValues, entry])
  }

  removeMedia(i: number): void {
    this.expandedMediaIds.delete(this.mediaValues[i]?.media_id)
    this.emitMedia(this.mediaValues.filter((_, idx) => idx !== i))
  }

  updateMedia(i: number, newVal: Partial<MediaValue>): void {
    this.emitMedia(this.mediaValues.map((m, idx) => (idx === i ? { ...m, ...newVal } : m)))
  }

  updateMediaConnector(i: number, newVal: Partial<MediaValue['connector']>): void {
    const m = this.mediaValues[i]
    this.updateMedia(i, { connector: { ...m.connector, ...newVal } })
  }

  getMediaItemsAt(i: number): { key: string; value: string }[] {
    return (this.mediaValues[i]?.connector.items ?? []).map((r) => {
      const k = Object.keys(r)[0] ?? ''
      return { key: k, value: r[k] ?? '' }
    })
  }

  addMediaItem(i: number): void {
    this.updateMediaConnector(i, { items: [...this.mediaValues[i].connector.items, { '': '' }] })
  }

  removeMediaItem(i: number, j: number): void {
    this.updateMediaConnector(i, { items: this.mediaValues[i].connector.items.filter((_, k) => k !== j) })
  }

  updateMediaItem(i: number, j: number, key: string, value: string): void {
    const items = this.mediaValues[i].connector.items.map((r, k) => (k === j ? { [key]: value } : r))
    this.updateMediaConnector(i, { items })
  }
}
