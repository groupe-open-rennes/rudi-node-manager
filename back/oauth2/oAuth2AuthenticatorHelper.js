import { readFileSync } from 'node:fs'
import { getOAuth2AuthenticatorsFile } from '../config/config.js'
import { OAuth2AuthenticatorDescription } from './model/oAuth2AuthenticatorDescription.js'
import { ViewSettings } from './model/viewSettings.js'
import { DocumentContent } from './model/documentContent.js'
import { logD, logE } from '../utils/logger.js'
import { BadRequestError, InternalServerError } from '../utils/errors.js'

const srcMod = 'oAuth2AuthenticatorHelper'

// Constants for icon URLs
const AUTHENTICATORS_ICONS_URL = 'oauth2/authenticators/icons/'
const RESOURCE_SEPARATOR = '@'
const ICON_RESOURCE_TYPE = 'icon'
const HOVER_ICON_RESOURCE_TYPE = 'hover-icon.png'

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
      if (authenticator.viewSettings.iconUrl) {
        viewSettings.iconUrl = AUTHENTICATORS_ICONS_URL + authenticator.name + RESOURCE_SEPARATOR + ICON_RESOURCE_TYPE
      }

      if (authenticator.viewSettings.hoverIconUrl) {
        viewSettings.hoverIconUrl =
          AUTHENTICATORS_ICONS_URL + authenticator.name + RESOURCE_SEPARATOR + HOVER_ICON_RESOURCE_TYPE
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

/**
 * Récupère l'icône d'un authentificateur OAuth2 et la retourne sous forme de DocumentContent.
 *
 * Flux équivalent à Java :
 * 1. Parser le nom de la ressource (authenticatorName@resourceType)
 * 2. Trouver la description du authenticator
 * 3. Récupérer l'URL de l'icône depuis les viewSettings
 * 4. Charger la ressource via DocumentContent.fromResource()
 * 5. Retourner le DocumentContent
 *
 * @param {String} authenticatorResourceName - Format : "authenticatorName@iconType" (ex: "lemon@icon")
 * @returns {Promise<DocumentContent>} DocumentContent contenant l'icône (métadonnées + buffer/stream)
 * @throws {BadRequestError} Si l'authenticateur ou l'icône n'existe pas
 * @throws {InternalServerError} Si le chargement de la ressource échoue
 *
 * @example
 * const doc = await getOAuth2AuthenticatorDescriptionIcon('lemon@icon')
 * // doc = { fileName: 'icon.png', contentType: 'image/png', fileSize: 12345, fileBuffer: ... }
 */
export async function getOAuth2AuthenticatorDescriptionIcon(authenticatorResourceName) {
  const srcFun = 'getOAuth2AuthenticatorDescriptionIcon'

  try {
    // ÉTAPE 1 : Parser le nom de la ressource
    // Input : "lemon@icon" ou "lemon@hover-icon.png"
    // Parsing :
    //   - authenticatorName = "lemon"
    //   - resourceType = "icon" ou "hover-icon.png"
    const resourceParts = authenticatorResourceName.split(RESOURCE_SEPARATOR)
    const authenticatorName = resourceParts[0]
    const resourceType = resourceParts[1] || ICON_RESOURCE_TYPE

    logD(srcMod, srcFun, `Fetching icon for authenticator: ${authenticatorName}, type: ${resourceType}`)

    // ÉTAPE 2 : Trouver la description du authenticator
    const oAuth2AuthenticatorDescription = getOAuth2AuthenticatorDescriptions().find(
      (authenticator) => authenticator.name.toLowerCase() === authenticatorName.toLowerCase()
    )

    if (!oAuth2AuthenticatorDescription) {
      throw new BadRequestError(`OAuth2 authenticator not found: ${authenticatorName}`, srcMod, srcFun)
    }

    if (!oAuth2AuthenticatorDescription.viewSettings) {
      throw new BadRequestError(`No view settings found for authenticator: ${authenticatorName}`, srcMod, srcFun)
    }

    // ÉTAPE 3 : Récupérer l'URL de l'icône depuis la config
    // Déterminer si c'est l'icône normale ou au survol
    let iconUrl

    if (
      resourceType.toLowerCase() === HOVER_ICON_RESOURCE_TYPE.toLowerCase() ||
      resourceType.toLowerCase() === 'hover-icon' ||
      resourceType.toLowerCase() === 'hover'
    ) {
      iconUrl = oAuth2AuthenticatorDescription.viewSettings.hoverIconUrl
    } else {
      iconUrl = oAuth2AuthenticatorDescription.viewSettings.iconUrl
    }

    if (!iconUrl) {
      throw new BadRequestError(
        `Icon URL not found for authenticator: ${authenticatorName}, type: ${resourceType}`,
        srcMod,
        srcFun
      )
    }

    logD(srcMod, srcFun, `Resolved icon URL: ${iconUrl}`)

    // ÉTAPE 4 : Charger la ressource via DocumentContent.fromResource()
    // C'est l'équivalent Java de :
    //   Resource resource = resourceLoader.getResource(iconUrl);
    //   return DocumentContent.fromResource(resource, false);
    const documentContent = await DocumentContent.fromResource(iconUrl, false)

    logD(
      srcMod,
      srcFun,
      `Successfully loaded icon for ${authenticatorName}: ${documentContent.fileName} (${documentContent.fileSize} bytes)`
    )

    return documentContent
  } catch (error) {
    logE(srcMod, srcFun, `Error loading OAuth2 authenticator icon: ${error.message}`)

    // Re-throw les erreurs métier (BadRequestError, InternalServerError)
    if (error instanceof BadRequestError || error instanceof InternalServerError) {
      throw error
    }

    // Convertir les autres erreurs en InternalServerError
    throw new InternalServerError(`Failed to load OAuth2 authenticator icon: ${error.message}`, srcMod, srcFun)
  }
}
