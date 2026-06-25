export enum interface_contract_code {
  DOWNLOAD = 'dwnl',
  GENERIC_DATA = 'gdata',
  TEMPORAL_BAR_CHART = 'tpbc',
  WFS = 'wfs',
  WMS = 'wms',
  WMTS = 'wmts',
  CUSTOM = 'custom',
  DOWNLOAD_TEMPORAL = 'dwnl_temporal',
  DOWNLOAD_SPACIAL = 'dwnl_spacial',
  DOWNLOAD_TEMPORAL_AND_SPACIAL = 'dwnl_temporal_spacial',
}

export enum interface_contract_type {
  STRING = 'String',
  BOOLEAN = 'Boolean',
  DATE = 'Date',
  NUMBER = 'Number',
  LONG = 'Long',
  FLOAT = 'Float',
  ENUM = 'Enum',
}

export type interface_contract = {
  [key in interface_contract_code]: {
    parameterDefaults: {
      key: string
      type: interface_contract_type
      usage: string
      required: boolean
      isMultiple: boolean
      values: string[]
    }[]
    allowCustomFields: boolean
  }
}

export const INTERFACE_CONTRACT: interface_contract = {
  [interface_contract_code.DOWNLOAD]: {
    parameterDefaults: [],
    allowCustomFields: false,
  },
  [interface_contract_code.GENERIC_DATA]: {
    parameterDefaults: [],
    allowCustomFields: false,
  },
  [interface_contract_code.TEMPORAL_BAR_CHART]: {
    parameterDefaults: [],
    allowCustomFields: false,
  },
  [interface_contract_code.WFS]: {
    parameterDefaults: [
      {
        key: 'version1',
        type: interface_contract_type.STRING,
        usage: 'Version du service WFS',
        required: false,
        isMultiple: false,
        values: ['1.0.0', '1.1.0', '2.0.0'],
      },
      {
        key: 'version2',
        type: interface_contract_type.STRING,
        usage: 'Version du service WFS',
        required: false,
        isMultiple: true,
        values: ['1.0.0', '1.1.0', '2.0.0'],
      },
      {
        key: 'version3',
        type: interface_contract_type.DATE,
        usage: 'Version du service WFS',
        required: false,
        isMultiple: false,
        values: ['1.0.0', '1.1.0', '2.0.0'],
      },
      {
        key: 'version4',
        type: interface_contract_type.NUMBER,
        usage: 'Version du service WFS',
        required: true,
        isMultiple: false,
        values: ['1.0.0', '1.1.0', '2.0.0'],
      },
      {
        key: 'version5',
        type: interface_contract_type.LONG,
        usage: 'Version du service WFS',
        required: false,
        isMultiple: false,
        values: ['1.0.0', '1.1.0', '2.0.0'],
      },
      {
        key: 'version6',
        type: interface_contract_type.FLOAT,
        usage: 'Version du service WFS',
        required: false,
        isMultiple: false,
        values: ['1.0.0', '1.1.0', '2.0.0'],
      },
      {
        key: 'version7',
        type: interface_contract_type.ENUM,
        usage: 'Version du service WFS',
        required: false,
        isMultiple: true,
        values: ['1.0.0', '1.1.0', '2.0.0'],
      },
    ],
    allowCustomFields: true,
  },
  [interface_contract_code.WMS]: {
    parameterDefaults: [],
    allowCustomFields: true,
  },
  [interface_contract_code.WMTS]: {
    parameterDefaults: [],
    allowCustomFields: false,
  },
  [interface_contract_code.CUSTOM]: {
    parameterDefaults: [],
    allowCustomFields: false,
  },
  [interface_contract_code.DOWNLOAD_TEMPORAL]: {
    parameterDefaults: [],
    allowCustomFields: false,
  },
  [interface_contract_code.DOWNLOAD_SPACIAL]: {
    parameterDefaults: [],
    allowCustomFields: false,
  },
  [interface_contract_code.DOWNLOAD_TEMPORAL_AND_SPACIAL]: {
    parameterDefaults: [],
    allowCustomFields: false,
  },
}

export type MediaParamItem = {
  key: string
  value: string
  isDefault: boolean
  isMultiple?: boolean
  required?: boolean
  usage?: string
  contractType?: interface_contract_type
  enumOptions?: { value: string; label: string }[]
}
