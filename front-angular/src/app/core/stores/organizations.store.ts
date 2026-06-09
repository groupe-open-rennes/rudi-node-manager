import { inject } from '@angular/core'
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals'
import { rxMethod } from '@ngrx/signals/rxjs-interop'
import { tapResponse } from '@ngrx/operators'
import { pipe, switchMap } from 'rxjs'
import { Organization } from '@/app/core/models/organization.type'
import { OrganizationsService } from '@/app/core/services/organizations.service'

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

    createOrganization(organization: Organization): ReturnType<OrganizationsService['createOrganization']> {
      return organizationsService.createOrganization(organization)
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
