// -------------------------------------------------------------------------------------------------
// Internal dependencies
// -------------------------------------------------------------------------------------------------
import { getOAuth2AuthenticatorDescriptions, filterValues } from '../oauth2/oAuth2AuthenticatorHelper.js'
import { logD, logE } from '../utils/logger.js'

// -------------------------------------------------------------------------------------------------
// Constants
// -------------------------------------------------------------------------------------------------
const srcMod = 'oauth2Controller'

// -------------------------------------------------------------------------------------------------
// Controllers
// -------------------------------------------------------------------------------------------------

/**
 * GET /oauth2/authenticators
 * Récupère la liste des authenticateurs OAuth2 configurés (version publique sans secrets)
 * Utilisé par le frontend pour afficher les boutons de connexion OAuth2
 */
export function getOAuth2Authenticators(req, reply) {
  const srcFun = 'getOAuth2Authenticators'

  try {
    logD(srcMod, srcFun, 'Fetching OAuth2 authenticators for frontend')

    // Charger tous les authenticateurs depuis la configuration
    const allAuthenticators = getOAuth2AuthenticatorDescriptions()

    // Filtrer pour retourner seulement la version publique (full = false)
    const publicAuthenticators = filterValues(allAuthenticators, false)

    logD(srcMod, srcFun, `Returning ${publicAuthenticators.length} OAuth2 authenticator(s) to frontend`)

    return reply.status(200).send({
      status: 'OK',
      count: publicAuthenticators.length,
      authenticators: publicAuthenticators,
    })
  } catch (error) {
    logE(srcMod, srcFun, `Error fetching OAuth2 authenticators: ${error.message}`)
    throw error
  }
}
