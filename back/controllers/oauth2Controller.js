// -------------------------------------------------------------------------------------------------
// Internal dependencies
// -------------------------------------------------------------------------------------------------
import {
  getOAuth2AuthenticatorDescriptions,
  filterValues,
  getOAuth2AuthenticatorDescriptionIcon,
} from '../oauth2/oAuth2AuthenticatorHelper.js'
import { logD, logE } from '../utils/logger.js'

// -------------------------------------------------------------------------------------------------
// Constants
// -------------------------------------------------------------------------------------------------
const mod = 'oauth2Controller'

// -------------------------------------------------------------------------------------------------
// Controllers
// -------------------------------------------------------------------------------------------------

/**
 * GET /oauth2/authenticators
 * Récupère la liste des authenticateurs OAuth2 configurés (version publique sans secrets)
 * Utilisé par le frontend pour afficher les boutons de connexion OAuth2
 */
export function getOAuth2Authenticators(req, reply) {
  const fun = 'getOAuth2Authenticators'

  logD(mod, fun, 'Fetching OAuth2 authenticators for frontend')

  // Charger tous les authenticateurs depuis la configuration
  const allAuthenticators = getOAuth2AuthenticatorDescriptions()

  // Filtrer pour retourner seulement la version publique (full = false)
  const publicAuthenticators = filterValues(allAuthenticators, false)

  logD(mod, fun, `Returning ${publicAuthenticators.length} OAuth2 authenticator(s) to frontend`)

  return reply.status(200).json(publicAuthenticators)
}

export async function getOAuth2AuthenticatorIcon(req, reply) {
  const fun = 'getOAuth2AuthenticatorIcon'

  const { 'authenticator-name': authenticatorName } = req.params

  logD(mod, fun, `Fetching OAuth2 authenticator icon for: ${authenticatorName}`)

  const documentContent = await getOAuth2AuthenticatorDescriptionIcon(authenticatorName)

  if (!documentContent) {
    logE(mod, fun, `Icon not found for authenticator: ${authenticatorName}`)
    return reply.status(404).json({ error: `Icon not found for authenticator: ${authenticatorName}` })
  }

  // Retourner le fichier binaire avec les bons headers
  reply.set('Content-Type', documentContent.contentType)
  reply.set('Content-Length', documentContent.fileSize)
  reply.set('Content-Disposition', `inline; filename="${documentContent.fileName}"`)
  reply.set('Cache-Control', 'public, max-age=86400')

  return reply.status(200).send(documentContent.fileBuffer)
}
