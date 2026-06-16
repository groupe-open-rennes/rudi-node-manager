import { DynamicFormDesc } from '@/app/core/models/dynamicForm.model'
import { HttpClient } from '@angular/common/http'
import { Component, OnInit } from '@angular/core'
import { MatIconModule } from '@angular/material/icon'
import { DynamicFormComponent } from '@/app/shared/components/dynamic/dynamic-form/dynamic-form.component'
import { ButtonComponent } from '@/app/shared/components/button/button.component'

@Component({
  selector: 'app-metadata',
  imports: [MatIconModule, DynamicFormComponent, ButtonComponent],
  templateUrl: './metadata.component.html',
  styleUrl: './metadata.component.scss',
})
export class MetadataComponent implements OnInit {
  form: DynamicFormDesc | null = null
  formValues: Record<string, unknown> = {}
  loading = false

  constructor(private readonly http: HttpClient) {}

  ngOnInit(): void {
    this.fetchForm()
  }

  fetchForm(): void {
    this.loading = true
    this.http.get<DynamicFormDesc>('/manager/api/open/test-metadata').subscribe({
      next: (res) => {
        const sections = res?.sections
        this.form = sections?.length ? res : null
        this.formValues = {}
        if (this.form) {
          for (const section of this.form.sections) {
            for (const field of section.fields) {
              this.formValues[field.name] = null
            }
          }
        }
        this.loading = false
      },
      error: () => {
        this.form = null
        this.loading = false
      },
    })
  }

  onSubmit = (values: Record<string, unknown>): void => {
    const metadata = this.buildMetadata(values)
    console.log('Données à envoyer au catalogue :', JSON.stringify(metadata, null, 2))
    // TODO: l'url : manager/api/catalog/resources
  }

  readonly buildMetadata = (v: Record<string, unknown>): Record<string, unknown> => {
    return {
      global_id: v['global_id'] as string,
      local_id: v['local_id'] as string | undefined,
      doi: v['doi'] as string | undefined,
      resource_title: v['resource_title'] as string,
      collection_tag: v['collection_tag'] as string | undefined,
      synopsis: (v['synopsis'] as { lang: string; text: string }[]) ?? [],
      summary: (v['summary'] as { lang: string; text: string; html: string }[]) ?? [],
      theme: v['theme'] as string,
      keywords:
        typeof v['keywords'] === 'string'
          ? v['keywords']
              .split(/[,;]+/)
              .map((k: string) => k.trim())
              .filter(Boolean)
          : ((v['keywords'] as string[]) ?? []),
      dataset_update_frequency: v['dataset_update_frequency'] as string | undefined,
      producer: v['producer'] as { organization_id: string; organization_name: string },
      contacts: (v['contacts'] as { contact_id: string; contact_name: string; email: string }[]) ?? [],
      available_formats: v['available_formats'],
      resource_languages: (v['resource_languages'] as string[]) ?? ['fr'],
      dataset_dates: {
        created: v['created'] as string,
        updated: v['updated'] as string,
        validated: v['validated'] as string | undefined,
        published: v['published'] as string | undefined,
        deleted: v['deleted'] as string | undefined,
      },
      storage_status: (v['storage_status'] as string) ?? 'pending',
      access_condition: {
        licence: {
          licence_type: v['licence_type'] as string,
          licence_label: v['licence_label'] as string | undefined,
          custom_licence_label: v['custom_licence_label'] as { lang: string; text: string }[] | undefined,
          custom_licence_uri: v['custom_licence_uri'] as string | undefined,
        },
        usage_constraint: v['usage_constraint'] as { lang: string; text: string }[] | undefined,
        bibliographical_reference: v['bibliographical_reference'] as { lang: string; text: string }[] | undefined,
        confidentiality: {
          restricted_access: Boolean(v['restricted_access']),
        },
      },
      metadata_info: {
        api_version: (v['metadata_api_version'] as string) ?? '',
        metadata_dates: {
          created: v['metadata_created'] as string,
          updated: v['updated'] as string,
        },
      },
    }
  }
}
