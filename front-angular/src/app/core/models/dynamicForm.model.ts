export interface DynamicFormDesc {
  sections: DynamicSectionDesc[]
}

export interface DynamicSectionDesc {
  name: string
  label: string
  fields: DynamicFieldDesc[]
}

export type DynamicFieldType =
  | 'STRING'
  | 'TEXTAREA'
  | 'INTEGER'
  | 'FLOAT'
  | 'DATE'
  | 'DATETIME'
  | 'BOOLEAN'
  | 'ENUM'
  | 'DICTIONARY_STRING'
  | 'DICTIONARY_TEXTAREA'
  | 'DICTIONARY_TEXTAREA_RICH'
  | 'FILE'
  | 'MEDIA'

export type DynamicValidatorType =
  | 'REQUIRED'
  | 'MIN_LENGTH'
  | 'MAX_LENGTH'
  | 'MIN'
  | 'MAX'
  | 'MULTI'
  | 'ENDPOINT'
  | 'MAX_FILE_SIZE'
  | 'MEDIA_CONFIG'

export interface DynamicEndpointValue {
  endpoint: string
  key?: string
  idKey?: string
  nameKey?: string
}

export interface DynamicMediaValue {
  media_type: string
  interface_contract: string
}

export interface DynamicValidatorDesc {
  type: DynamicValidatorType
  value?: string | number | boolean | DynamicEndpointValue | DynamicMediaValue
}

export interface DynamicFieldDesc {
  type: DynamicFieldType
  name: string
  label: string
  placeholder?: string
  help?: string
  readOnly: boolean
  validators: DynamicValidatorDesc[]
}

export interface MediaValue {
  media_type: string
  media_id: string
  media_name: string
  connector: {
    url: string
    interface_contract: string
    items: Record<string, string>[]
  }
}
