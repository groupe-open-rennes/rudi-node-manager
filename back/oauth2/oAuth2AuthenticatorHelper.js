import { readFileSync } from 'node:fs'
import { getOAuth2AuthenticatorsFile } from '../config/config.js'
import { OAuth2AuthenticatorDescription } from './model/oAuth2AuthenticatorDescription.js'
import { ViewSettings } from './model/viewSettings.js'
import { logD, logE } from '../utils/logger.js'
import { BadRequestError, RudiError, UnauthorizedError } from '../utils/errors.js'
import { createFrontUserTokens, getConsoleCookieOpts, getFrontCookieOpts } from '../utils/secu.js'
import { getPublicFront } from '../config/config.js'
import { getAuthenticatorByName } from './internal/oAuth2AuthenticatorRepository.js'
import {
  buildAuthorizationUrl,
  validateCallbackPayload,
  resolveCallbackContext,
  fetchClaimsFromProvider,
  normalizeCallbackResult,
} from './oAuth2AuthenticatorService.js'
import { buildCurrentRequestUrl, createOAuth2ClientConfiguration } from './internal/oAuth2ClientConfiguration.js'
import * as openidClient from 'openid-client'
import { shortenStateForLogs } from './internal/oAuth2StateStore.js'

const mod = 'oAuth2AuthenticatorHelper'

// -----------------------------------------------------------------------------
// Controller entry point: OAuth2 authorize redirect URL generation
// -----------------------------------------------------------------------------
export async function authenticateThroughAuthenticatorByName(authenticatorName) {
  const fun = 'authenticateThroughAuthenticatorByName'

  logD(mod, fun, `Redirecting to OAuth2 authenticator: ${authenticatorName}`)

  const authenticator = getAuthenticatorByName(authenticatorName)
  if (!authenticator) {
    logE(mod, fun, `Authenticator not found: ${authenticatorName}`)
    throw new BadRequestError(`Authenticator not found: ${authenticatorName}`, mod, fun)
  }

  const authorizationUrl = await buildAuthorizationUrl(authenticator)
  logD(mod, fun, `Redirecting to identity server URL: ${authorizationUrl}`)
  return authorizationUrl
}

// -----------------------------------------------------------------------------
// Controller entry point: OAuth2 authenticators configuration loading
// -----------------------------------------------------------------------------
export { getOAuth2AuthenticatorDescriptions } from './internal/oAuth2AuthenticatorRepository.js'

function resolveServerTemplate(value, serverUrl) {
  if (!value) return value
  return `${value}`.replaceAll('${serverUrl}', `${serverUrl}`)
}

function normalizeScope(scope) {
  if (!scope) return 'openid profile email'
  return `${scope}`
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .join(' ')
}

function buildAuthorizationUrl(authenticator) {
  const srcFun = 'buildAuthorizationUrl'
  const providerAuthorizationUri = resolveServerTemplate(
    authenticator?.provider?.authorizationUri,
    authenticator?.serverUrl
  )

  const authorizationUri = providerAuthorizationUri || pathJoin(authenticator?.serverUrl, 'oauth2', 'authorize')
  const redirectUri = resolveServerTemplate(authenticator?.redirectUrl, authenticator?.serverUrl)

  if (!authorizationUri) {
    throw new BadRequestError('Missing OAuth2 provider authorizationUri', srcMod, srcFun)
  }
  if (!redirectUri) {
    throw new BadRequestError('Missing OAuth2 redirectUrl', srcMod, srcFun)
  }
  if (!authenticator?.clientId) {
    throw new BadRequestError('Missing OAuth2 clientId', srcMod, srcFun)
  }

  let url
  try {
    url = new URL(authorizationUri)
  } catch {
    throw new BadRequestError(`Invalid OAuth2 authorizationUri: ${authorizationUri}`, srcMod, srcFun)
  }

  url.searchParams.set('response_type', 'code')
  url.searchParams.set('client_id', authenticator.clientId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('scope', normalizeScope(authenticator.scope))
  url.searchParams.set('state', uuidv4())

  const additionalParameters = authenticator?.provider?.additionalParameters
  if (additionalParameters && typeof additionalParameters === 'object') {
    Object.entries(additionalParameters).forEach(([key, value]) => {
      if (key && value !== undefined && value !== null) {
        url.searchParams.set(`${key}`, `${value}`)
      }
    })
  }

  return url.toString()
}

// -----------------------------------------------------------------------------
// Controller entry point: public/safe projection for UI consumption
// -----------------------------------------------------------------------------
export { filterValues } from './internal/oAuth2PublicView.js'

// -----------------------------------------------------------------------------
// Controller entry point: authenticator icon resource resolution
// -----------------------------------------------------------------------------
export { getOAuth2AuthenticatorDescriptionIcon } from './internal/oAuth2PublicView.js'

// -----------------------------------------------------------------------------
// Controller entry point: OAuth2 callback flow
// -----------------------------------------------------------------------------
export async function processOAuth2Callback({ code, state, req }) {
  const fun = 'processOAuth2Callback'
  validateCallbackPayload(code, state, fun)
  const { stateContext, authenticator } = resolveCallbackContext(state, fun)

  try {
    const { serverConfig } = await createOAuth2ClientConfiguration(authenticator)
    const currentUrl = buildCurrentRequestUrl(req)

    const checks = {
      expectedState: stateContext.state,
    }
    if (authenticator.requireProofKey) {
      checks.pkceCodeVerifier = stateContext.codeVerifier
    }

    const tokenSet = await openidClient.authorizationCodeGrant(serverConfig, currentUrl, checks)
    const idTokenClaims = tokenSet?.claims?.() || {}
    const claims = await fetchClaimsFromProvider(serverConfig, tokenSet, idTokenClaims)

    return normalizeCallbackResult(authenticator, claims, tokenSet, serverConfig)
  } catch (error) {
    logE(mod, fun, `OAuth2 callback processing failed for state='${shortenStateForLogs(state)}': ${error?.message}`)

    if (error instanceof BadRequestError || error instanceof UnauthorizedError) {
      throw error
    }

    throw new RudiError(
      'OAuth2 provider communication failed while processing callback',
      502,
      'Bad Gateway',
      'Failed to exchange authorization code with OAuth2 provider',
      mod,
      fun
    )
  }
}

function toManagerOAuth2User(callbackResult) {
  return {
    username: `${callbackResult.subject}`,
    email: callbackResult.email,
    roles: Array.isArray(callbackResult.rolesClaim) ? callbackResult.rolesClaim : [],
    authProvider: callbackResult.provider,
    authIssuer: callbackResult.issuer,
  }
}

/**
 * Controller entry point: finalize OAuth2 callback into Manager auth cookies + front redirect.
 *
 * @param {object} params callback processing context
 * @param {*} params.req express request
 * @param {*} params.reply express response
 * @param {object} params.callbackResult normalized callback result
 * @returns {Promise<*>} express redirect response
 */
export async function completeOAuth2ManagerLogin({ req, reply, callbackResult }) {
  const fun = 'completeOAuth2ManagerLogin'
  const user = toManagerOAuth2User(callbackResult)

  await new Promise((resolve, reject) => {
    req.login(user, { session: false }, (err) => {
      if (err) return reject(err)
      return resolve()
    })
  })

  const { consoleToken, pmFrontToken, exp } = createFrontUserTokens(user)
  const frontRedirectUrl = getPublicFront()

  // Récupérer la description de l'authentificateur correspondant
  let oAuth2AuthenticatorDescription = getOAuth2AuthenticatorDescriptions().filter((authenticator) => {
    return authenticator.name === authenticatorName
  })[0]

  return reply
    .cookie('consoleToken', consoleToken, getConsoleCookieOpts(exp))
    .cookie('pmFrontToken', pmFrontToken, getFrontCookieOpts(exp))
    .redirect(302, frontRedirectUrl)
}

export function authenticateThroughAuthenticatorByName(authenticatorName) {
  const srcFun = 'authenticateThroughAuthenticatorByName'

  logD(srcMod, srcFun, `Redirecting to OAuth2 authenticator: ${authenticatorName}`)

  // Récupérer la description de l'authentificateur correspondant
  const oAuth2AuthenticatorDescription = getOAuth2AuthenticatorDescriptions().find(
    (authenticator) => authenticator.name === authenticatorName
  )

  if (oAuth2AuthenticatorDescription) {
    const authorizationUrl = buildAuthorizationUrl(oAuth2AuthenticatorDescription)
    logD(srcMod, srcFun, `Redirecting to identity server URL: ${authorizationUrl}`)
    return authorizationUrl
  } else {
    logE(srcMod, srcFun, `Authenticator not found: ${authenticatorName}`)
    throw new BadRequestError(`Authenticator not found: ${authenticatorName}`, srcMod, srcFun)
  }
}
