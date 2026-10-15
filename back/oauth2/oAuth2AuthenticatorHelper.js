import { readFileSync } from 'node:fs'
import { getOAuth2AuthenticatorsFile, getPublicManager } from '../config/config.js'
import { pathJoin, uuidv4 } from '../utils/utils.js'
import { OAuth2AuthenticatorDescription } from './model/oAuth2AuthenticatorDescription.js'
import { ViewSettings } from './model/viewSettings.js'
import { DocumentContent } from './model/documentContent.js'
import { logD, logE } from '../utils/logger.js'
import { BadRequestError, InternalServerError } from '../utils/errors.js'

const srcMod = 'oAuth2AuthenticatorHelper'

// Constants for icon URLs - include full path /manager/api/oauth2/authenticators/icons
const AUTHENTICATORS_ICONS_URL = getPublicManager('api', 'oauth2', 'authenticators', 'icons')
const RESOURCE_SEPARATOR = '@'
const ICON_RESOURCE_TYPE = 'icon'
const HOVER_ICON_RESOURCE_TYPE = 'hover-icon'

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

/**
 * Charge les configurations OAuth2 depuis le fichier défini en configuration
 * et les transforme en liste d'objets OAuth2AuthenticatorDescription
 *
 * @returns {OAuth2AuthenticatorDescription[]} Liste des authenticateurs OAuth2 configurés
 * @throws {InternalServerError} Si le fichier ne peut pas être lu
 * @throws {BadRequestError} Si le contenu est mal formaté
 */
export function getOAuth2AuthenticatorDescriptions() {
  const srcFun = 'getOAuth2AuthenticatorDescriptions'

  try {
    const configFilePath = getOAuth2AuthenticatorsFile()
    logD(srcMod, srcFun, `Loading authenticators from: ${configFilePath}`)

    const fileContent = readFileSync(configFilePath, 'utf-8')
    const authenticatorsData = JSON.parse(fileContent)

    if (!Array.isArray(authenticatorsData)) {
      throw new BadRequestError(
        `Invalid OAuth2 authenticators configuration: expected an array, got ${typeof authenticatorsData}`,
        srcMod,
        srcFun
      )
    }

    const authenticators = authenticatorsData.map((data) => new OAuth2AuthenticatorDescription(data))

    logD(
      srcMod,
      srcFun,
      `Loaded ${authenticators.length} authenticator(s): ${authenticators.map((a) => a.name).join(', ')}`
    )

    return authenticators
  } catch (error) {
    logE(srcMod, srcFun, `Error loading authenticators: ${error.message}`)
    if (error instanceof BadRequestError) throw error
    throw new InternalServerError(
      `Failed to load OAuth2 authenticators configuration: ${error.message}`,
      srcMod,
      srcFun
    )
  }
}

/**
 * Filtre les descripteurs d'authenticateurs OAuth2 en supprimant les informations sensibles si nécessaire
 *
 * @param {OAuth2AuthenticatorDescription[]} authenticators - Liste des authenticateurs à filtrer
 * @param {boolean} full - Si true, retourne la liste complète avec tous les champs sensibles
 *                         Si false, retourne une version publique sans secrets
 * @returns {OAuth2AuthenticatorDescription[]} Liste filtrée des authenticateurs
 */
export function filterValues(authenticators, full = false) {
  const srcFun = 'filterValues'
  if (!Array.isArray(authenticators)) {
    logE(srcMod, srcFun, 'Input is not an array')
    return []
  }

  if (full) {
    return authenticators
  }

  // Retourne une version publique sans les champs sensibles (clientId, clientSecret, provider, etc.)
  return authenticators.map((authenticator) => {
    const viewSettings = {}

    if (authenticator.viewSettings) {
      // Copier les champs publics de viewSettings
      if (authenticator.viewSettings.isolated !== undefined) {
        viewSettings.isolated = authenticator.viewSettings.isolated
      }

      if (authenticator.viewSettings.cssClass) {
        viewSettings.cssClass = authenticator.viewSettings.cssClass
      }

      // Construire les URLs des icônes
      // Construire les URLs des icônes de manière propre avec pathJoin
      if (authenticator.viewSettings.iconUrl) {
        viewSettings.iconUrl = pathJoin(
          AUTHENTICATORS_ICONS_URL,
          authenticator.name + RESOURCE_SEPARATOR + ICON_RESOURCE_TYPE
        )
      }

      if (authenticator.viewSettings.hoverIconUrl) {
        viewSettings.hoverIconUrl = pathJoin(
          AUTHENTICATORS_ICONS_URL,
          authenticator.name + RESOURCE_SEPARATOR + HOVER_ICON_RESOURCE_TYPE
        )
      }

      // Copier les liens si présents
      if (Array.isArray(authenticator.viewSettings.links) && authenticator.viewSettings.links.length > 0) {
        viewSettings.links = [...authenticator.viewSettings.links]
      }
    }

    // Créer une nouvelle instance avec seulement les champs publics
    return new OAuth2AuthenticatorDescription({
      name: authenticator.name,
      label: authenticator.label,
      description: authenticator.description,
      viewSettings: new ViewSettings(viewSettings),
    })
  })
}

export async function getOAuth2AuthenticatorDescriptionIcon(authenticatorResourceName) {
  let resourceParts = authenticatorResourceName.split(RESOURCE_SEPARATOR)
  let authenticatorName
  let resourceType
  if (resourceParts.length >= 1) {
    authenticatorName = resourceParts[0]
    resourceType = resourceParts[1]
  } else {
    authenticatorName = authenticatorResourceName
    resourceType = ICON_RESOURCE_TYPE
  }

  // Récupérer la description de l'authentificateur correspondant
  let oAuth2AuthenticatorDescription = getOAuth2AuthenticatorDescriptions().find(
    (authenticator) => authenticator.name === authenticatorName
  )

  if (oAuth2AuthenticatorDescription?.viewSettings) {
    if (
      resourceType.toLowerCase() === HOVER_ICON_RESOURCE_TYPE.toLowerCase() &&
      oAuth2AuthenticatorDescription.viewSettings.hoverIconUrl
    ) {
      let iconUrl = oAuth2AuthenticatorDescription.viewSettings.hoverIconUrl
      return await DocumentContent.fromResource(iconUrl, false)
    } else if (
      resourceType.toLowerCase() === ICON_RESOURCE_TYPE.toLowerCase() &&
      oAuth2AuthenticatorDescription.viewSettings.iconUrl
    ) {
      let iconUrl = oAuth2AuthenticatorDescription.viewSettings.iconUrl
      return await DocumentContent.fromResource(iconUrl, false)
    }
  }
  return null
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
