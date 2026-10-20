import { logD, logE } from '../utils/logger.js'
import { BadRequestError, RudiError, UnauthorizedError } from '../utils/errors.js'
import { getAuthenticatorByName, getOAuth2AuthenticatorDescriptions } from './internal/oAuth2AuthenticatorRepository.js'
import { filterValues, getOAuth2AuthenticatorDescriptionIcon } from './internal/oAuth2PublicView.js'
import { buildAuthorizationUrl } from './oAuth2AuthenticatorService.js'

const srcMod = 'oAuth2AuthenticatorHelper'

// -----------------------------------------------------------------------------
// Controller entry point: OAuth2 authorize redirect URL generation
// -----------------------------------------------------------------------------
export async function authenticateThroughAuthenticatorByName(authenticatorName) {
  const srcFun = 'authenticateThroughAuthenticatorByName'

  logD(srcMod, srcFun, `Redirecting to OAuth2 authenticator: ${authenticatorName}`)

  const authenticator = getAuthenticatorByName(authenticatorName)
  if (!authenticator) {
    logE(srcMod, srcFun, `Authenticator not found: ${authenticatorName}`)
    throw new BadRequestError(`Authenticator not found: ${authenticatorName}`, srcMod, srcFun)
  }

  const authorizationUrl = await buildAuthorizationUrl(authenticator)
  logD(srcMod, srcFun, `Redirecting to identity server URL: ${authorizationUrl}`)
  return authorizationUrl
}

// -----------------------------------------------------------------------------
// Controller entry point: OAuth2 authenticators configuration loading
// -----------------------------------------------------------------------------
export { getOAuth2AuthenticatorDescriptions }

// -----------------------------------------------------------------------------
// Controller entry point: public/safe projection for UI consumption
// -----------------------------------------------------------------------------
export { filterValues }

// -----------------------------------------------------------------------------
// Controller entry point: authenticator icon resource resolution
// -----------------------------------------------------------------------------
export { getOAuth2AuthenticatorDescriptionIcon }
