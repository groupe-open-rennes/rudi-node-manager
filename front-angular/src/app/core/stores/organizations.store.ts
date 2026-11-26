import { inject } from '@angular/core'
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals'
import { rxMethod } from '@ngrx/signals/rxjs-interop'
import { tapResponse } from '@ngrx/operators'
import { catchError, map, pipe, switchMap, throwError } from 'rxjs'
import { Organization } from '@/app/core/models/organization.type'
import { OrganizationsService } from '@/app/core/services/organizations.service'

export class OrganizationImageUploadError extends Error {
  constructor(override readonly cause: unknown) {
    super('Organization image upload failed')
  }
}

interface OrganizationsState {
  organizations: Organization[]
  loading: boolean
}

const initialState: OrganizationsState = {
  organizations: [],
  loading: false,
}

export const OrganizationsStore = signalStore(
  withState<OrganizationsState>(initialState),

  withMethods((store, organizationsService = inject(OrganizationsService)) => ({
    fetchOrganizations: rxMethod<void>(
      pipe(
        switchMap(() => {
          patchState(store, { loading: true })
          return organizationsService.getOrganizations().pipe(
            tapResponse({
              next: (organizations) => patchState(store, { organizations, loading: false }),
              error: () => patchState(store, { loading: false }),
            })
          )
        })
      )
    ),

    refreshOrganization(organizationId: string): ReturnType<OrganizationsService['getOrganization']> {
      return organizationsService.getOrganization(organizationId).pipe(
        map((organization) => {
          patchState(store, {
            organizations: store.organizations().map((current) =>
              current.organization_id === organizationId ? organization : current
            ),
          })
          return organization
        })
      )
    },

    getImageUrl(organization: Organization): string | null {
      return organizationsService.getImageUrl(organization)
    },

    createOrganization(organization: Organization, image: File | null = null): ReturnType<OrganizationsService['createOrganization']> {
      if (!image) {
        return organizationsService.createOrganization(organization)
      } else {
        return organizationsService
          .uploadOrganizationImage(image)
          .pipe(
            catchError((err) => throwError(() => new OrganizationImageUploadError(err))),
            switchMap(({ media_id }) =>
              organizationsService.createOrganization({ ...organization, organization_image: media_id })
            )
          )
      }
    },

    updateOrganization(organization: Organization): ReturnType<OrganizationsService['updateOrganization']> {
      return organizationsService.updateOrganization(organization)
    },

    deleteOrganization(organization: Organization): ReturnType<OrganizationsService['deleteOrganization']> {
      return organizationsService.deleteOrganization(organization.organization_id)
    },

    attachOrganization(organization: Organization): ReturnType<OrganizationsService['attachOrganization']> {
      return organizationsService.attachOrganization(organization.organization_id)
    },

    detachOrganization(organization: Organization): ReturnType<OrganizationsService['detachOrganization']> {
      return organizationsService.detachOrganization(organization.organization_id)
    },
  }))
)
