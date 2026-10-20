import * as openidClient from 'openid-client'
import { RudiError, UnauthorizedError } from '../utils/errors.js'
import { ROLE_READ } from '../database/scripts/initDatabase.js'
import {
  buildCurrentRequestUrl,
  createOAuth2ClientConfiguration,
  normalizeScope,
} from './internal/oAuth2ClientConfiguration.js'
import {
  consumeOAuth2StateContext,
  nowEpochMs,
  OAUTH2_STATE_TTL_MS,
  saveOAuth2StateContext,
  shortenStateForLogs,
} from './internal/oAuth2StateStore.js'

import { logD, logE } from '../utils/logger.js'
import { getAuthenticatorByName } from './internal/oAuth2AuthenticatorRepository.js'
import { BadRequestError } from '../utils/errors.js'

const mod = 'oAuth2AuthenticatorService'
const DEFAULT_ROLE_CLAIM_ATTRIBUTE = 'profile'

function normalizeRolesClaim(rawRoles) {
  if (Array.isArray(rawRoles)) return rawRoles
  if (!rawRoles) return []
  if (typeof rawRoles === 'string') {
    return rawRoles
      .split(',')
      .map((role) => role.trim())
      .filter(Boolean)
  }
  return [rawRoles]
}

function getRoleClaimFromClaims(claims, authenticator) {
  const roleClaim = authenticator?.provider?.userRolesAttribute || DEFAULT_ROLE_CLAIM_ATTRIBUTE
  return claims[roleClaim] ?? ROLE_READ
}

async function buildAuthorizationUrl(authenticator) {
  const fun = 'buildAuthorizationUrl'
  const { serverConfig, redirectUri } = await createOAuth2ClientConfiguration(authenticator)

  const state = openidClient.randomState()
  let codeVerifier
  const authorizationParameters = {
    redirect_uri: redirectUri,
    scope: normalizeScope(authenticator.scope),
    state,
  }

  if (authenticator.requireProofKey) {
    codeVerifier = openidClient.randomPKCECodeVerifier()
    const codeChallenge = await openidClient.calculatePKCECodeChallenge(codeVerifier)
    authorizationParameters.code_challenge = codeChallenge
    authorizationParameters.code_challenge_method = 'S256'
  }

  const additionalParameters = authenticator?.provider?.additionalParameters
  if (additionalParameters && typeof additionalParameters === 'object') {
    Object.entries(additionalParameters).forEach(([key, value]) => {
      if (key && value !== undefined && value !== null) {
        authorizationParameters[key] = `${value}`
      }
    })
  }

  saveOAuth2StateContext(state, {
    state,
    authenticatorName: authenticator.name,
    codeVerifier,
    redirectUri,
    createdAtMs: nowEpochMs(),
    expiresAtMs: nowEpochMs() + OAUTH2_STATE_TTL_MS,
  })

  logD(mod, fun, `Stored OAuth2 state context for '${authenticator.name}' state='${shortenStateForLogs(state)}'`)

  const redirectUrl = openidClient.buildAuthorizationUrl(serverConfig, authorizationParameters)
  return redirectUrl.toString()
}

async function fetchClaimsFromProvider(serverConfig, tokens, idTokenClaims) {
  const fun = 'fetchClaimsFromProvider'
  let claims = idTokenClaims || {}

  if (tokens?.access_token && serverConfig.serverMetadata().userinfo_endpoint && claims?.sub && !claims?.email) {
    try {
      const userInfoClaims = await openidClient.fetchUserInfo(serverConfig, tokens.access_token, `${claims.sub}`)
      claims = { ...userInfoClaims, ...claims }
    } catch (error) {
      logE(mod, fun, `Unable to fetch userinfo claims: ${error?.message || error}`)
    }
  }

  return claims
}

function validateCallbackPayload(code, state, fun) {
  if (!code) {
    throw new BadRequestError('Missing OAuth2 callback parameter: code', mod, fun)
  }
  if (!state) {
    throw new BadRequestError('Missing OAuth2 callback parameter: state', mod, fun)
  }
}

function resolveCallbackContext(state, fun) {
  const stateContext = consumeOAuth2StateContext(state)
  if (!stateContext) {
    throw new UnauthorizedError('OAuth2 callback state is invalid, expired, or already consumed', mod, fun)
  }

  const authenticator = getAuthenticatorByName(stateContext.authenticatorName)
  if (!authenticator) {
    throw new BadRequestError(`Authenticator not found: ${stateContext.authenticatorName}`, mod, fun)
  }

  return { stateContext, authenticator }
}

function normalizeCallbackResult(authenticator, claims, tokenSet, serverConfig) {
  const userNameAttribute = authenticator?.provider?.userNameAttribute || 'sub'
  const subject = claims?.[userNameAttribute] || claims?.sub

  if (!subject) {
    throw new UnauthorizedError(
      `OAuth2 callback does not contain a usable user identifier claim ('${userNameAttribute}')`,
      mod,
      'normalizeCallbackResult'
    )
  }

  const rawRolesClaim = getRoleClaimFromClaims(claims, authenticator)
  const expiresIn = tokenSet?.expiresIn?.()
  const expiresAt = Number.isFinite(expiresIn) ? Math.floor(nowEpochMs() / 1000) + expiresIn : undefined

  return {
    provider: authenticator.name,
    subject: `${subject}`,
    email: claims?.email,
    rolesClaim: normalizeRolesClaim(rawRolesClaim),
    issuer: claims?.iss || serverConfig?.serverMetadata?.().issuer,
    expiresAt,
  }
}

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
