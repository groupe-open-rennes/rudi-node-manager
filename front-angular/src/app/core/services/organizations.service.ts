import { Injectable } from '@angular/core'
import { HttpClient } from '@angular/common/http'
import { Observable } from 'rxjs'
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
