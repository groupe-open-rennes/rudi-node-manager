import { Injectable } from '@angular/core'
import { HttpClient } from '@angular/common/http'
import { Observable, of } from 'rxjs'
import { API_ENDPOINTS } from '@/app/core/constantes/API_ENDPOINTS'
import { Organization } from '../models/organization.type'
import { ConfService } from '@/app/core/services/conf.service'

@Injectable({ providedIn: 'root' })
export class OrganizationsService {
  constructor(
    private http: HttpClient,
    private readonly confService: ConfService
  ) {}

  getOrganizations(): Observable<Organization[]> {
    return this.http.get<Organization[]>(API_ENDPOINTS.catalog.organizations, { withCredentials: true })
  }

  getOrganization(organizationId: string): Observable<Organization> {
    return this.http.get<Organization>(API_ENDPOINTS.catalog.organizationById(organizationId), { withCredentials: true })
  }

  /**
   * When a Portal is connected, fresh data are fetched from the Portal and saved locally before
   * being returned. Otherwise, the local organization is returned.
   */
  refreshOrganization(organizationId: string): Observable<Organization> {
    if (!this.confService.isPortalConnected()) return this.getOrganization(organizationId)
    return this.http.get<Organization>(API_ENDPOINTS.catalog.portalOrganizationById(organizationId), {
      withCredentials: true,
    })
  }

  syncOrganizationLogos(organizationIds: string[]): Observable<Organization[]> {
    if (!this.confService.isPortalConnected() || organizationIds.length === 0) return of([])
    return this.http.post<Organization[]>(
      API_ENDPOINTS.catalog.portalOrganizationLogos,
      { organization_ids: organizationIds },
      { withCredentials: true }
    )
  }

  getImageUrl(organization: Organization): string | null {
    const storageUrl = this.confService.currentConf?.storagePubUrl
    if (!storageUrl || !organization.organization_image) return null
    return `${storageUrl.replace(/\/$/, '')}/download/${organization.organization_image}`
  }

  createOrganization(organization: Organization): Observable<Organization> {
    return this.http.post<Organization>(API_ENDPOINTS.catalog.organizations, organization, { withCredentials: true })
  }

  uploadOrganizationImage(image: File): Observable<{ media_id: string }> {
    return this.http.post<{ media_id: string }>(API_ENDPOINTS.storage.organizationImage, image, {
      headers: { 'Content-Type': image.type, 'X-File-Name': encodeURIComponent(image.name) },
      withCredentials: true,
    })
  }

  updateOrganization(organization: Organization): Observable<Organization> {
    return this.http.put<Organization>(API_ENDPOINTS.catalog.organizations, organization, { withCredentials: true })
  }

  deleteOrganization(organizationId: string): Observable<void> {
    return this.http.delete<void>(API_ENDPOINTS.catalog.organizationById(organizationId), { withCredentials: true })
  }

  attachOrganization(organizationId: string): Observable<void> {
    return this.http.post<void>(API_ENDPOINTS.catalog.attachOrganization(organizationId), {}, { withCredentials: true })
  }

  detachOrganization(organizationId: string): Observable<void> {
    return this.http.post<void>(API_ENDPOINTS.catalog.detachOrganization(organizationId), {}, { withCredentials: true })
  }
}
