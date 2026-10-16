import { MediaValue } from '@/app/core/models/dynamicForm.type'
import { interface_contract, interface_contract_code } from '@/app/core/models/mediaInterfaceContract.type'
import { API_ENDPOINTS } from '@/app/core/constantes/API_ENDPOINTS'
import { ConfService } from '@/app/core/services/conf.service'
import { DynamicEnumService } from '@/app/core/services/dynamic-enum.service'
import { DynamicFormService } from '@/app/core/services/dynamic-form.service'
import { DynamicFormStore } from '@/app/core/stores/dynamic-form.store'
import { SnackBarService } from '@/app/core/services/snackbar.service'
import { Level } from '@/app/shared/components/notification-template/notification-template.component'
import { Component, effect, inject, Input, OnInit, ViewChild } from '@angular/core'
import { ActivatedRoute, Router } from '@angular/router'
import { MatIconModule } from '@angular/material/icon'
import { DynamicFormComponent } from '@/app/shared/components/dynamic/dynamic-form/dynamic-form.component'
import { ButtonComponent } from '@/app/shared/components/button/button.component'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { defaultChecksum } from '@/app/core/constantes/MEDIA'

@Component({
  selector: 'app-metadata-form',
  imports: [MatIconModule, DynamicFormComponent, ButtonComponent, TranslateModule],
  providers: [DynamicFormStore],
  templateUrl: './metadata-form.component.html',
  styleUrl: './metadata-form.component.scss',
})
export class MetadataFormComponent implements OnInit {
  protected readonly store: InstanceType<typeof DynamicFormStore> = inject(DynamicFormStore)
  private readonly confService = inject(ConfService)
  private readonly enumService = inject(DynamicEnumService)
  private readonly snackBarService = inject(SnackBarService)
  private readonly dynamicFormService = inject(DynamicFormService)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)
  private readonly translate = inject(TranslateService)
  @Input() initialData?: Record<string, unknown>
  @ViewChild(DynamicFormComponent) dynamicForm?: DynamicFormComponent
  formValues: Record<string, unknown> = {}

  constructor() {
    effect(() => {
      const form = this.store.form()
      const values: Record<string, unknown> = {}
      if (form) {
        for (const section of form.sections) {
          for (const field of section.fields) {
            values[field.name] = null
          }
        }
      }
      const now = new Date().toISOString().substring(0, 16)
      if (this.initialData) {
        const extracted = this.fromMetadata(this.initialData)
        for (const [key, val] of Object.entries(extracted)) {
          if (val !== undefined) {
            values[key] = val
          }
        }
      } else {
        values['global_id'] = crypto.randomUUID()
        values['created'] = now
        values['metadata_created'] = now
      }
      values['updated'] = now
      values['metadata_updated'] = now
      this.formValues = values
    })
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')
    if (id) {
      this.dynamicFormService.getRecordById(id).subscribe({
        next: (record) => {
          this.initialData = record
          this.fetchForm()
        },
        error: () => this.fetchForm(),
      })
    } else {
      this.fetchForm()
    }
  }

  fetchForm(): void {
    this.store.fetchForm()
  }

  resetFormValues(): void {
    this.fetchForm()
  }

  onSubmit = (values: Record<string, unknown>): void => {
    const files = (values['files'] as unknown[]) ?? []
    const services = (values['services'] as unknown[]) ?? []
    if (!files.length && !services.length) {
      this.snackBarService.openSnackBar(
        { message: this.translate.instant('metadata.feedback.atLeastOneMedia'), level: Level.ERROR },
        3000
      )
      return
    }
    const metadata = this.buildMetadata(values)
    const isEdit = Boolean(this.initialData?.['global_id'])
    const request$ = isEdit ? this.store.updateRecord(metadata) : this.store.createRecord(metadata)
    request$.subscribe({
      next: () => {
        this.snackBarService.openSnackBar(
          {
            message: this.translate.instant(
              isEdit ? 'metadata.feedback.saveSuccessEdited' : 'metadata.feedback.saveSuccessCreated'
            ),
            level: Level.SUCCESS,
            keepBeforeSecondRouteChange: true,
          },
          3000
        )
        this.router.navigate(['/metadata'])
      },
      error: (err) => {
        console.error(err)
        this.snackBarService.openSnackBar(
          {
            message: this.translate.instant(
              isEdit ? 'metadata.feedback.saveErrorEdited' : 'metadata.feedback.saveErrorCreated'
            ),
            level: Level.ERROR,
          },
          3000
        )
      },
    })
  }

  private toMediaValue(raw: File | Partial<MediaValue>): MediaValue {
    const mediaId = crypto.randomUUID()
    const now = new Date().toISOString()
    if (raw instanceof File) {
      return {
        media_type: 'FILE',
        media_id: mediaId,
        media_name: raw.name,
        media_dates: { created: now, updated: now },
        connector: {
          url: `${this.confService.currentConf?.storagePubUrl}/download/${mediaId}`,
          interface_contract: 'dwnl',
        },
        file_type: raw.type || 'text/plain',
        file_size: raw.size,
        checksum: defaultChecksum
      }
    }
    const code = raw.connector?.interface_contract as interface_contract_code
    const contract = this.enumService.getRawData<interface_contract>(API_ENDPOINTS.open.interfaceContract)
    const connector_parameters = (raw.connector_parameters ?? [])
      .filter((it) => it.value?.trim())
      .flatMap(({ key, value }) => {
        const def = contract?.[code]?.parameterDefaults.find((d) => d.key === key)
        if (def?.isMultiple) {
          return value
            .split(',')
            .map((v) => ({ key, value: v.trim() }))
            .filter((p) => p.value)
        }
        return [{ key, value }]
      })
    return {
      media_id: mediaId,
      media_dates: { created: now, updated: now },
      ...raw,
      checksum: {
        ...defaultChecksum,
        ...raw.checksum,
      },
      connector: {
        url: raw.connector?.url ?? '',
        interface_contract: raw.connector?.interface_contract ?? '',
      },
      ...(connector_parameters.length ? { connector_parameters } : {}),
    } as MediaValue
  }

  readonly buildMetadata = (item: Record<string, unknown>): Record<string, unknown> => {
    const contactIds = item['contacts'] as string[] | null
    const contacts = contactIds?.length
      ? contactIds.map(
          (id) =>
            (this.enumService
              .getRawItems(API_ENDPOINTS.catalog.objectList('contacts'))
              .find((c) => c['contact_id'] === id) ?? {
              contact_id: id,
            }) as { contact_id: string; contact_name: string; email: string }
        )
      : null
    const available_formats = [
      ...((item['files'] as unknown[]) ?? []).map((f) => this.toMediaValue(f as File)),
      ...((item['services'] as Partial<MediaValue>[]) ?? []).map((s) => this.toMediaValue(s)),
    ]

    return {
      global_id: item['global_id'],
      local_id: item['local_id'],
      doi: item['doi'],
      resource_title: item['resource_title'],
      collection_tag: item['collection_tag'],
      synopsis: item['synopsis'] ?? [],
      summary: item['summary'] ?? [],
      theme: item['theme'],
      keywords:
        typeof item['keywords'] === 'string'
          ? item['keywords']
              .split(/[,;]+/)
              .map((k: string) => k.trim())
              .filter(Boolean)
          : (item['keywords'] ?? []),
      dataset_update_frequency: item['dataset_update_frequency'],
      producer: this.enumService
        .getRawItems(API_ENDPOINTS.catalog.organizations)
        .find((o) => o['organization_id'] === item['producer']) ??
        this.initialData?.['producer'] ?? {
          organization_id: item['producer'],
          organization_name: null,
          organization_caption: null,
          organization_summary: null,
          organization_status: null,
          linked_producer_status: null,
        },
      ...(contacts?.length ? { contacts } : {}),
      ...(available_formats.length ? { available_formats } : {}),
      resource_languages: item['resource_languages'] ?? ['fr'],
      ...(item['start_date'] || item['end_date']
        ? {
            temporal_spread: {
              start_date: item['start_date'] as string | undefined,
              end_date: item['end_date'] as string | undefined,
            },
          }
        : {}),
      ...(item['numbers_of_records'] != null || item['number_of_fields'] != null
        ? {
            dataset_size: {
              numbers_of_records: item['numbers_of_records'] == null ? undefined : Number(item['numbers_of_records']),
              number_of_fields: item['number_of_fields'] == null ? undefined : Number(item['number_of_fields']),
            },
          }
        : {}),
      ...(item['geography'] ? { geography: item['geography'] } : {}),
      dataset_dates: {
        created: item['created'] as string,
        updated: item['updated'] as string,
        validated: item['validated'] as string | undefined,
        published: item['published'] as string | undefined,
        deleted: item['deleted'] as string | undefined,
      },
      storage_status: item['storage_status'] ?? 'pending',
      access_condition: {
        licence: {
          licence_type: item['licence_type'] as string,
          ...(item['licence_type'] === 'STANDARD'
            ? { licence_label: item['licence_label'] as string | undefined }
            : {
                custom_licence_label: item['custom_licence_label'] as { lang: string; text: string }[] | undefined,
                custom_licence_uri: item['custom_licence_uri'] as string | undefined,
              }),
        },
        usage_constraint: item['usage_constraint'] as { lang: string; text: string }[] | undefined,
        bibliographical_reference: item['bibliographical_reference'] as { lang: string; text: string }[] | undefined,
        mandatory_mention: item['mandatory_mention'] as { lang: string; text: string }[] | undefined,
        access_constraint: item['access_constraint'] as { lang: string; text: string }[] | undefined,
        other_constraints: item['other_constraints'] as { lang: string; text: string }[] | undefined,
        confidentiality: {
          restricted_access: Boolean(item['restricted_access']),
        },
      },
      metadata_info: {
        api_version: (item['metadata_api_version'] as string) ?? '',
        metadata_dates: {
          created: item['metadata_created'] as string | undefined,
          updated: item['metadata_updated'] as string | undefined,
          validated: item['metadata_validated'] as string | undefined,
          published: item['metadata_published'] as string | undefined,
        },
        ...(item['metadata_provider']
          ? { metadata_provider: item['metadata_provider'] as { organization_id: string; organization_name: string } }
          : {}),
        ...(item['metadata_contacts']
          ? {
              metadata_contacts: (item['metadata_contacts'] as string[]).map(
                (id) =>
                  (this.enumService
                    .getRawItems(API_ENDPOINTS.catalog.objectList('contacts'))
                    .find((c) => c['contact_id'] === id) ?? { contact_id: id }) as {
                    contact_id: string
                    contact_name: string
                    email: string
                  }
              ),
            }
          : {}),
      },
    }
  }

  private fromMetadata(item: Record<string, unknown>): Record<string, unknown> {
    const temporal = item['temporal_spread'] as { start_date?: string; end_date?: string } | undefined
    const datasetSize = item['dataset_size'] as { numbers_of_records?: number; number_of_fields?: number } | undefined
    const accessCondition = item['access_condition'] as Record<string, unknown> | undefined
    const licence = accessCondition?.['licence'] as Record<string, unknown> | undefined
    const confidentiality = accessCondition?.['confidentiality'] as { restricted_access?: boolean } | undefined
    const metadataInfo = item['metadata_info'] as Record<string, unknown> | undefined
    const metadataDates = metadataInfo?.['metadata_dates'] as Record<string, string | undefined> | undefined
    const datasetDates = item['dataset_dates'] as Record<string, string | undefined> | undefined
    const producer = item['producer'] as Record<string, unknown> | undefined
    const availableFormats = (item['available_formats'] as Record<string, unknown>[] | undefined) ?? []

    const toDate = (v: string | undefined): string | undefined => v?.substring(0, 10)
    const toDateTime = (v: string | undefined): string | undefined => v?.substring(0, 16)

    return {
      global_id: item['global_id'],
      local_id: item['local_id'],
      doi: item['doi'],
      resource_title: item['resource_title'],
      collection_tag: item['collection_tag'],
      synopsis: item['synopsis'],
      summary: item['summary'],
      theme: item['theme'],
      keywords: item['keywords'],
      dataset_update_frequency: item['dataset_update_frequency'],
      producer: producer?.['organization_id'],
      contacts: Array.isArray(item['contacts'])
        ? (item['contacts'] as Record<string, unknown>[]).map((c) => c['contact_id'])
        : undefined,
      files: availableFormats.filter((f) => f['media_type'] === 'FILE') as unknown as MediaValue[],
      services: availableFormats.filter((f) => f['media_type'] !== 'FILE') as unknown as MediaValue[],
      resource_languages: item['resource_languages'],
      start_date: toDate(temporal?.start_date),
      end_date: toDate(temporal?.end_date),
      numbers_of_records: datasetSize?.numbers_of_records,
      number_of_fields: datasetSize?.number_of_fields,
      geography: item['geography'],
      created: toDateTime(datasetDates?.['created']),
      updated: toDateTime(datasetDates?.['updated']),
      validated: toDate(datasetDates?.['validated']),
      published: toDate(datasetDates?.['published']),
      deleted: toDate(datasetDates?.['deleted']),
      storage_status: item['storage_status'],
      licence_type: licence?.['licence_type'],
      licence_label: licence?.['licence_label'],
      custom_licence_label: licence?.['custom_licence_label'],
      custom_licence_uri: licence?.['custom_licence_uri'],
      usage_constraint: accessCondition?.['usage_constraint'],
      bibliographical_reference: accessCondition?.['bibliographical_reference'],
      mandatory_mention: accessCondition?.['mandatory_mention'],
      access_constraint: accessCondition?.['access_constraint'],
      other_constraints: accessCondition?.['other_constraints'],
      restricted_access: confidentiality?.restricted_access,
      metadata_api_version: metadataInfo?.['api_version'],
      metadata_created: toDateTime(metadataDates?.['created']),
      metadata_updated: toDateTime(metadataDates?.['updated']),
      metadata_validated: toDate(metadataDates?.['validated']),
      metadata_published: toDate(metadataDates?.['published']),
      metadata_provider: metadataInfo?.['metadata_provider'],
      metadata_contacts: Array.isArray(metadataInfo?.['metadata_contacts'])
        ? metadataInfo['metadata_contacts'].map((c) => c['contact_id'])
        : undefined,
    }
  }
}
