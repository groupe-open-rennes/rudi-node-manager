export interface Organization {
  organization_id: string
  organization_name: string
  organization_caption?: string
  organization_summary?: string
  organization_address?: string
  organization_image?: string
  organization_url?: string
  organization_email?: string
  organization_phone?: string
  linked_producer_status?: LinkedProducerStatus
  organization_status?: OrganizationStatus
}

export enum OrganizationStatus {
  'NULL' = 'NULL',
  'DRAFT' = 'DRAFT',
  'IN_PROGRESS' = 'IN_PROGRESS',
  'CANCELLED' = 'CANCELLED',
  'VALIDATED' = 'VALIDATED',
  'DISENGAGED' = 'DISENGAGED',
}

export enum LinkedProducerStatus {
  'NULL' = 'NULL',
  'DRAFT' = 'DRAFT',
  'IN_PROGRESS' = 'IN_PROGRESS',
  'CANCELLED' = 'CANCELLED',
  'VALIDATED' = 'VALIDATED',
  'DISENGAGED' = 'DISENGAGED',
  'DETACH_IN_PROGRESS' = 'DETACH_IN_PROGRESS',
}
