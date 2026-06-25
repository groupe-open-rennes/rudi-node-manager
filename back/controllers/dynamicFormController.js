const mod = 'dynFormCtrl'

// -------------------------------------------------------------------------------------------------
// External dependencies
// -------------------------------------------------------------------------------------------------
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// -------------------------------------------------------------------------------------------------
// Internal dependencies
// -------------------------------------------------------------------------------------------------
import { logW } from '../utils/logger.js'
import { handleError } from './errorHandler.js'

// -------------------------------------------------------------------------------------------------
// Controller
// -------------------------------------------------------------------------------------------------
const METADATA_FORM_PATH = fileURLToPath(new URL('../dynamicForms/metadata.dynamic.json', import.meta.url))

export const getDynamicForm = (req, reply) => {
  const fun = 'getDynamicForm'
  try {
    const content = readFileSync(METADATA_FORM_PATH, 'utf-8')
    return reply.status(200).json(JSON.parse(content))
  } catch (err) {
    logW(mod, fun, err)
    return handleError(req, reply, err, 500, fun)
  }
}
