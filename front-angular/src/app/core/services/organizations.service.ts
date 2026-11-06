import { Injectable } from '@angular/core'
import { HttpClient } from '@angular/common/http'
import { Observable } from 'rxjs'
import { API_ENDPOINTS } from '@/app/core/constantes/API_ENDPOINTS'
import { Organization } from '../models/organization.type'

@Injectable({ providedIn: 'root' })
export class OrganizationsService {
  constructor(private http: HttpClient) {}

  getOrganizations(): Observable<Organization[]> {
    return this.http.get<Organization[]>(API_ENDPOINTS.catalog.organizations, { withCredentials: true })
  }

  createOrganization(organization: Organization): Observable<Organization> {
    return this.http.post<Organization>(API_ENDPOINTS.catalog.organizations, organization, { withCredentials: true })
  }

  uploadOrganizationImage(image: File): Observable<{ attachment_id: string }> {
    const formData = new FormData()
    formData.append('file', image, image.name)
    return this.http.post<{ attachment_id: string }>(API_ENDPOINTS.catalog.organizationImage, formData, {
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
