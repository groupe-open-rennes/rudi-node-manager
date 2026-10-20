import { readFileSync } from 'node:fs'
import { getOAuth2AuthenticatorsFile } from '../../config/config.js'
import { OAuth2AuthenticatorDescription } from '../model/oAuth2AuthenticatorDescription.js'
import { logD, logE } from '../../utils/logger.js'
import { BadRequestError, InternalServerError } from '../../utils/errors.js'

const mod = 'oAuth2AuthenticatorRepository'

/**
 * Load OAuth2 authenticators from configured JSON file.
 *
 * @returns {OAuth2AuthenticatorDescription[]} configured OAuth2 authenticators
 */
export function getOAuth2AuthenticatorDescriptions() {
  const fun = 'getOAuth2AuthenticatorDescriptions'

  try {
    const configFilePath = getOAuth2AuthenticatorsFile()
    logD(mod, fun, `Loading authenticators from: ${configFilePath}`)

    const fileContent = readFileSync(configFilePath, 'utf-8')
    const authenticatorsData = JSON.parse(fileContent)

    if (!Array.isArray(authenticatorsData)) {
      throw new BadRequestError(
        `Invalid OAuth2 authenticators configuration: expected an array, got ${typeof authenticatorsData}`,
        mod,
        fun
      )
    }

    const authenticators = authenticatorsData.map((data) => new OAuth2AuthenticatorDescription(data))

    logD(mod, fun, `Loaded ${authenticators.length} authenticator(s): ${authenticators.map((a) => a.name).join(', ')}`)

    return authenticators
  } catch (error) {
    logE(mod, fun, `Error loading authenticators: ${error.message}`)
    if (error instanceof BadRequestError) throw error
    throw new InternalServerError(`Failed to load OAuth2 authenticators configuration: ${error.message}`, mod, fun)
  }
}

/**
 * Find one authenticator by name.
 *
 * @param {string} authenticatorName authenticator unique name
 * @returns {OAuth2AuthenticatorDescription | undefined} matching authenticator
 */
export function getAuthenticatorByName(authenticatorName) {
  const fun = 'getAuthenticatorByName'
  logD(mod, fun, `Searching for authenticator with name: ${authenticatorName}`)
  return getOAuth2AuthenticatorDescriptions().find((authenticator) => authenticator.name === authenticatorName)
}
