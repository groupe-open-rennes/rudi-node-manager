import { randomUUID } from 'node:crypto'
import { logD, logE } from '../utils/logger.js'
import { BadRequestError, RudiError, UnauthorizedError } from '../utils/errors.js'
import {
  CONSOLE_TOKEN_NAME,
  createFrontUserTokens,
  getConsoleCookieOpts,
  getFrontCookieOpts,
  PM_FRONT_TOKEN_NAME,
  REFRESH_TOKEN_NAME,
} from '../utils/secu.js'
import { getFrontendUrl } from '../config/config.js'
import {
  dbGetUserByUsername,
  dbOpen,
  dbRegisterUser,
  dbUpdateUser,
  dbUpdateUserRoles,
  dbClose,
  dbGetUserRolesByUsername,
} from '../database/database.js'
import { ROLE_ADMIN, ROLE_EDIT, ROLE_MONITOR, ROLE_READ, ROLE_SU } from '../database/scripts/databaseConstants.js'
import { getAuthenticatorByName } from './internal/oAuth2AuthenticatorRepository.js'
import { extractRoleIdentifiersFromClaims, resolveSubjectFromClaims } from './internal/oAuth2ClaimUtils.js'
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

const OAUTH2_ROLE_MAPPING = {
  rudi_rm_su: ROLE_SU,
  rudi_rm_admin: ROLE_ADMIN,
  rudi_rm_monitor: ROLE_MONITOR,
  rudi_rm_editor: ROLE_EDIT,
  rudi_rm_reader: ROLE_READ,
}

function mapAndNormalizeRoles(roles) {
  if (!Array.isArray(roles) || roles.length === 0) return [ROLE_READ]

  const mapped = roles.map((rawRole) => OAUTH2_ROLE_MAPPING[`${rawRole}`.trim()]).filter(Boolean)

  const uniqueMapped = [...new Set(mapped)]
  return uniqueMapped.length > 0 ? uniqueMapped : [ROLE_READ]
}

function normalizeDbRoles(roles) {
  if (Array.isArray(roles)) {
    return roles
  }
  if (!roles) {
    return []
  }

  return `${roles}`
    .split(',')
    .map((role) => role.trim())
    .filter(Boolean)
}

function toDbNullableString(value) {
  return value === undefined ? null : value
}

async function syncOAuth2User(callbackResult) {
  const fun = 'syncOAuth2User'
  const db = dbOpen()
  const tokenRoles = mapAndNormalizeRoles(callbackResult.rolesClaim)
  const emailFromClaims = toDbNullableString(callbackResult.email)
  try {
    const username = `${callbackResult.subject}`
    const existingUser = await dbGetUserByUsername(db, username) // NOSONAR
    if (!existingUser) {
      const randomPassword = randomUUID()
      const { id } = await dbRegisterUser(db, {
        username,
        email: emailFromClaims,
        password: randomPassword,
      })
      await dbUpdateUserRoles(db, { userId: id, username, roles: tokenRoles })
      return { id, username, email: emailFromClaims, roles: tokenRoles }
    }

    const existingRoles = normalizeDbRoles(await dbGetUserRolesByUsername(db, username))
    const rolesMerged = [...new Set([...existingRoles, ...tokenRoles])]
    logD(mod, fun, `rolesMerged for '${username}': ${JSON.stringify(rolesMerged)}`)

    const userEmail = emailFromClaims ?? toDbNullableString(existingUser.email)
    await dbUpdateUser(db, { id: existingUser.id, username, email: userEmail })
    await dbUpdateUserRoles(db, { userId: existingUser.id, username, roles: rolesMerged })

    return {
      id: existingUser.id,
      username,
      email: userEmail,
      roles: rolesMerged,
    }
  } catch (error) {
    logE(mod, fun, `Failed to synchronize OAuth2 user '${callbackResult?.subject}': ${error?.message}`)
    throw error
  } finally {
    dbClose(db)
  }
}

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
 * Build a Manager user from already validated OAuth2 JWT claims.
 * - resolves user identity from claims
 * - synchronizes user in DB (create/update + roles)
 * - returns a req.user-compatible object
 */
export async function buildManagerOAuth2UserFromValidatedClaims({ provider, claims }) {
  const fun = 'buildManagerOAuth2UserFromValidatedClaims'
  const authenticator = provider ? getAuthenticatorByName(provider) : undefined
  const { userNameAttribute, subject } = resolveSubjectFromClaims(claims, authenticator)

  if (!subject) {
    throw new UnauthorizedError(
      `OAuth2 token does not contain a usable user identifier claim ('${userNameAttribute}')`,
      mod,
      fun
    )
  }

  const rolesClaim = extractRoleIdentifiersFromClaims(claims, authenticator)

  const callbackResult = {
    provider: provider || 'oauth2-jwt',
    subject: `${subject}`,
    email: claims?.email,
    rolesClaim,
    issuer: claims?.iss,
    idToken: null,
    expiresAt: claims?.exp,
  }

  return await getUserFromCallbackResult(callbackResult)
}

async function getUserFromCallbackResult(callbackResult) {
  const syncedUser = await syncOAuth2User(callbackResult)

  return {
    ...toManagerOAuth2User(callbackResult),
    id: syncedUser.id,
    email: syncedUser.email,
    roles: normalizeDbRoles(syncedUser.roles),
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
  const user = await getUserFromCallbackResult(callbackResult)
  await new Promise((resolve, reject) => {
    req.login(user, { session: false }, (err) => {
      if (err) {
        return reject(err)
      }
      return resolve()
    })
  })
  const frontRedirectUrl = getFrontendUrl()

  if (callbackResult && callbackResult.idToken) {
    return reply
      .cookie(CONSOLE_TOKEN_NAME, callbackResult.idToken, getConsoleCookieOpts(callbackResult.expiresAt))
      .cookie(PM_FRONT_TOKEN_NAME, callbackResult.idToken, getFrontCookieOpts(callbackResult.expiresAt))
      .cookie(REFRESH_TOKEN_NAME, callbackResult.xToken, getFrontCookieOpts(callbackResult.expiresAt))
      .redirect(302, frontRedirectUrl)
  }

  const tokens = createFrontUserTokens(user)
  return reply
    .cookie(CONSOLE_TOKEN_NAME, tokens.consoleToken, getConsoleCookieOpts(tokens.exp))
    .cookie(PM_FRONT_TOKEN_NAME, tokens.pmFrontToken, getFrontCookieOpts(tokens.exp))
    .cookie(REFRESH_TOKEN_NAME, tokens.refreshToken, getFrontCookieOpts(tokens.refreshTokenExpiration))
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
