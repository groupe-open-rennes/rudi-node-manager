const mod = 'mediaCtrl'

// -------------------------------------------------------------------------------------------------
// External dependencies
// -------------------------------------------------------------------------------------------------
import { extractJwt } from '@aqmo.org/jwt-lib'
import axios from 'axios'
import { randomUUID } from 'node:crypto'

// -------------------------------------------------------------------------------------------------
// Internal dependencies
// -------------------------------------------------------------------------------------------------
import { CATALOG, getCatalogAdminUrl, getStorageDwnlUrl, getStorageUrl, MANAGER, STORAGE } from '../config/config.js'
import { dbGetUserByUsername } from '../database/database.js'
import { NotFoundError, RudiError, UnauthorizedError } from '../utils/errors.js'
import { logD, logE, logW } from '../utils/logger.js'
import {
  CONSOLE_TOKEN_NAME,
  extractCookieFromReq,
  getCatalogHeaders,
  getStorageHeaders,
  getTokenFromStorageForUser,
  readJwtBody,
} from '../utils/secu.js'
import { beautify, cleanErrMsg } from '../utils/utils.js'
import { handleError, treatAxiosError } from './errorHandler.js'

// -------------------------------------------------------------------------------------------------
// Functions
// -------------------------------------------------------------------------------------------------
export async function getStoragePublicUrl(req, reply) {
  const fun = 'getStoragePublicUrl'
  try {
    const res = await axios.get(getStorageUrl('url'), getStorageHeaders())
    return reply ? reply.status(200).send(res?.data) : res?.data
  } catch (err) {
    // log.e(mod, fun, `An error occurred while trying to reach Storage module:`, Err)
    treatAxiosError(err, STORAGE, req, reply)
  }
}

async function getStorageTokenForRequest(req) {
  const jwt = extractCookieFromReq(req, CONSOLE_TOKEN_NAME) ?? extractJwt(req)
  if (!jwt) throw new UnauthorizedError('No JWT was found in the request')

  const jwtPayload = readJwtBody(jwt)
  const payloadUser = jwtPayload.user
  if (!payloadUser)
    throw new UnauthorizedError(`JWT body token should contain an identified user: ${beautify(jwtPayload)}`)

  const user = await dbGetUserByUsername(null, payloadUser.username) // NOSONAR
  if (!user) throw new NotFoundError(`User not found: ${payloadUser.username}`)

  return getTokenFromStorageForUser(user)
}

// Controllers
export async function getStorageToken(req, reply, next) {
  const fun = 'getStorageToken'
  try {
    const mediaToken = await getStorageTokenForRequest(req)

    return reply.status(200).send({ token: mediaToken })
  } catch (err) {
    logE(mod, fun, `!! Liaison avec le module “${STORAGE}” incomplète, création de JWT impossible: ` + err)
    if (err.code === 'ECONNREFUSED')
      return reply.status(500).json({
        statusCode: 500,
        message: `“${STORAGE}” module is apparently down, contact the RUDI node admin`,
        error: `Connection from “${MANAGER}” to “${STORAGE}” module failed`,
      })

    reply.status(err.statusCode ?? 500).json(err)
  }
}

export async function getMediaInfoById(req, reply, next) {
  const opType = 'get_media_info_by_id'
  const { id } = req.params
  try {
    const res = await axios.get(getCatalogAdminUrl('media', id), getCatalogHeaders())
    reply.status(200).json(res.data)
  } catch (err) {
    logW(mod, opType, cleanErrMsg(err))
    return treatAxiosError(err, CATALOG, req, reply)
  }
}

// Deprecated ? now use direct access
export function getDownloadById(req, reply, next) {
  const { id } = req.params
  return axios
    .get(getStorageDwnlUrl(id), {
      headers: { 'Media-Access-Method': 'Direct', 'Media-Access-Compression': true },
    })
    .then((resRUDI) => {
      const results = resRUDI.data
      reply.status(200).contentType(resRUDI.headers['Content-Type']).json(results)
    })
    .catch((err) => {
      handleError(req, reply, err, 500, 'get_download', 'media', `media+${id}`)
    })
}

export const ORGANIZATION_IMAGE_TYPES = ['image/jpeg', 'image/png']
export const ORGANIZATION_IMAGE_MAX_SIZE = 10 * 1024 * 1024
const LOGO_VERSION_HEADER = 'x-rudi-logo-version'

const readRequestBody = (req, maxSize) =>
  new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > maxSize) {
        req.destroy()
        return reject(RudiError.createRudiHttpError(413, `Image too large (max ${maxSize} bytes)`))
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })

const isPortalConnected = async () => {
  const res = await axios.get(getCatalogAdminUrl('check', 'portal', 'url'), getCatalogHeaders())
  return typeof res.data === 'string' && res.data.startsWith('http')
}

export async function uploadOrganizationImage(req, reply) {
  const fun = 'uploadOrganizationImage'
  try {
    // The organization image is only stored on the Portal: no need to go further without one
    let portalConnected
    try {
      portalConnected = await isPortalConnected()
    } catch (err) {
      logE(mod, fun, cleanErrMsg(err.response?.data ?? err))
      return treatAxiosError(err, CATALOG, req, reply)
    }
    if (!portalConnected)
      return reply.status(400).json({
        statusCode: 400,
        message: `No portal connected to this node: an organization image can only be stored on the Portal`,
      })

    const fileType = req.headers['content-type']
    if (!ORGANIZATION_IMAGE_TYPES.includes(fileType))
      return reply
        .status(400)
        .json({ statusCode: 400, message: `Image type not accepted: ${fileType} (accepted: ${ORGANIZATION_IMAGE_TYPES.join(', ')})` })

    const fileSize = Number(req.headers['content-length'])
    if (!fileSize) return reply.status(400).json({ statusCode: 400, message: 'Empty image' })
    if (fileSize > ORGANIZATION_IMAGE_MAX_SIZE)
      return reply.status(413).json({ statusCode: 413, message: `Image too large (max ${ORGANIZATION_IMAGE_MAX_SIZE} bytes)` })

    const imageContent = await readRequestBody(req, ORGANIZATION_IMAGE_MAX_SIZE)
    const encodedFileName = req.headers['x-file-name']

    // The Portal needs the image as an attachment uploaded with the Node's Portal token (held by
    // Catalog): the UUID returned by the Portal is the one to send in 'organization_image'
    let mediaId
    try {
      const portalRes = await axios.post(getCatalogAdminUrl('portal', 'attachments'), imageContent, {
        ...getCatalogHeaders({
          'Content-Type': fileType,
          ...(encodedFileName ? { 'X-File-Name': encodedFileName } : {}),
        }),
        maxBodyLength: ORGANIZATION_IMAGE_MAX_SIZE,
      })
      mediaId = portalRes.data?.attachment_id
      if (!mediaId) throw RudiError.createRudiHttpError(502, `No attachment UUID returned: ${beautify(portalRes.data)}`)
    } catch (err) {
      logE(mod, fun, cleanErrMsg(err.response?.data ?? err))
      return treatAxiosError(err, CATALOG, req, reply)
    }

    // A local copy is stored in Storage with the same UUID, so that the Node can display the image
    const fileName = decodeURIComponent(encodedFileName ?? mediaId)
    await storeOrganizationImage(req, mediaId, fileName, fileType, imageContent)
    return reply.status(200).json({ media_id: mediaId })
  } catch (err) {
    logE(mod, fun, cleanErrMsg(err.response?.data ?? err))
    return treatAxiosError(err, STORAGE, req, reply)
  }
}

const storeOrganizationImage = async (req, mediaId, fileName, fileType, imageContent) => {
  const fileMetadata = {
    media_id: mediaId,
    media_type: 'FILE',
    media_name: encodeURIComponent(fileName),
    file_type: fileType,
    file_size: imageContent.length,
  }

  const posted = await axios.post(getStorageUrl('post'), imageContent, {
    headers: {
      Authorization: `Bearer ${await getStorageTokenForRequest(req)}`,
      Accept: 'application/json, text/plain, */*',
      'Content-Type': 'application/octet-stream',
      'Content-Length': imageContent.length,
      file_metadata: JSON.stringify(fileMetadata),
    },
    maxBodyLength: ORGANIZATION_IMAGE_MAX_SIZE,
  })
  const commitInfo = Array.isArray(posted.data) ? posted.data.find((s) => s.status === 'commit_ready') : null
  if (!commitInfo) throw RudiError.createRudiHttpError(502, `Image not staged by ${STORAGE}: ${beautify(posted.data)}`)
  await commitOnStorage(mediaId, commitInfo.commit_uuid, commitInfo.zone_name)
}

const getFileNameFromContentDisposition = (contentDisposition) => {
  const value = `${contentDisposition ?? ''}`
  const encodedName = /filename\*\s*=\s*(?:UTF-8'[^']*')?"?([^";]+)"?/i.exec(value)?.[1]
  if (encodedName)
    try {
      return decodeURIComponent(encodedName.trim())
    } catch {
      return encodedName.trim()
    }
  return /filename\s*=\s*"?([^";]+)"?/i.exec(value)?.[1]?.trim()
}

export async function syncOrganizationLogo(req, organizationId) {
  const fun = 'syncOrganizationLogo'
  const logoUrl = getCatalogAdminUrl('portal', 'organizations', organizationId, 'logo')
  try {
    const logoRes = await axios.get(logoUrl, {
      ...getCatalogHeaders(),
      responseType: 'arraybuffer',
      maxContentLength: ORGANIZATION_IMAGE_MAX_SIZE,
      validateStatus: (status) => [200, 204, 304].includes(status),
    })
    if (logoRes.status === 304) return null

    let mediaId
    if (logoRes.status === 200) {
      const fileType = `${logoRes.headers['content-type'] ?? ''}`.split(';')[0].trim()
      if (!ORGANIZATION_IMAGE_TYPES.includes(fileType)) throw new Error(`Unexpected logo type: ${fileType}`)
      const logo = Buffer.from(logoRes.data ?? '')
      if (logo.length === 0) throw new Error('Empty logo')

      mediaId = randomUUID()
      const fileName = getFileNameFromContentDisposition(logoRes.headers['content-disposition']) || mediaId
      await storeOrganizationImage(req, mediaId, fileName, fileType, logo)
    }

    const res = await axios.put(
      logoUrl,
      { organization_image: mediaId, logo_version: logoRes.headers[LOGO_VERSION_HEADER] },
      getCatalogHeaders()
    )
    logD(mod, fun, `Logo ${mediaId ? 'updated' : 'removed'} for organization '${organizationId}'`)
    return res.data
  } catch (err) {
    const status = err.response?.status ?? err.statusCode
    logW(
      mod,
      fun,
      `Logo not refreshed for organization '${organizationId}': ${status ? `${status} ` : ''}${err.message}`
    )
    return null
  }
}

export async function commitFileOnStorage(req, reply) {
  try {
    const { media_id: mediaId, commit_uuid: commitId, zone_name: zoneName } = req.body
    const res = await commitOnStorage(mediaId, commitId, zoneName)
    reply.send(res)
  } catch (err) {
    return treatAxiosError(err, STORAGE, req, reply)
  }
}

export async function commitFileOnCatalog(req, reply) {
  try {
    const { media_id: mediaId, commit_uuid: commitId } = req.body
    const res = await commitOnCatalog(mediaId, commitId)
    reply.send(res)
  } catch (err) {
    return treatAxiosError(err, CATALOG, req, reply)
  }
}

export async function commitMediaFile(req, reply, next) {
  const fun = 'commitMediaFile'
  const { media_id: mediaId, commit_uuid: commitId, zone_name: zoneName } = req.body

  // Let's commit the media on Storage module
  try {
    await commitOnStorage(mediaId, commitId, zoneName)
  } catch (err) {
    logE(mod, fun, err + ` for media_id ${mediaId}`)
    return treatAxiosError(err, STORAGE, req, reply)
  }
  try {
    const resCatalogCommit = await commitOnCatalog(mediaId, commitId)
    const res = {
      status: 'OK',
      media_id: mediaId,
      commit_id: commitId,
      metadata_list: resCatalogCommit?.metadata_list,
    }
    return reply.status(200).send(res)
  } catch (err) {
    logW(mod, fun, cleanErrMsg(err))
    return treatAxiosError(err, CATALOG, req, reply)
  }
}

const commitOnStorage = async (mediaId, commitId, zoneName) => {
  const fun = 'commitOnStorage'
  try {
    // logD(mod, fun, 'commitUrl:', getStorageUrl('commit'))
    await axios.post(getStorageUrl('commit'), { commit_uuid: commitId, zone_name: zoneName }, getStorageHeaders())
    // logD(mod, fun, 'commit OK for', mediaId)
    return { status: 'OK', place: STORAGE, media_id: mediaId, commit_id: commitId }
  } catch (err) {
    // logE(mod, fun + '.origErr', err)
    if (err.code === 'ECONNREFUSED' || err.code === 'ERR_BAD_RESPONSE') {
      throw RudiError.createRudiHttpError(
        503,
        `La connection de “${MANAGER}” vers le module “${STORAGE}” a échoué: “${STORAGE}” semble injoignable, contactez l‘admin du noeud RUDI`
      )
    }

    const errMsg = `ERR ${err.response?.status ?? ''} Storage commit: ${beautify(err.response?.data) || err.response?.statusText || err}`
    logE(mod, fun, errMsg)
    // const e = { statusCode: err.response?.status, place: STORAGE, message: err.response?.data?.msg }
    // logE(mod, fun + '.test', e)

    throw RudiError.createRudiHttpError(err.response?.status, err.response?.data?.msg)
  }
}

const commitOnCatalog = async (mediaId, commitId) => {
  const fun = 'commitOnCatalog'
  try {
    logD(mod, fun, getCatalogAdminUrl('media', mediaId, 'commit'))
    const res = await axios.post(
      getCatalogAdminUrl('media', mediaId, 'commit'),
      { commit_id: commitId },
      getCatalogHeaders()
    )
    const commitInfo = res.data
    logD(mod, fun, `T commit API OK:`, beautify(commitInfo))
    return { place: CATALOG, ...commitInfo }
  } catch (err) {
    logE(
      fun,
      `T ERR ${err.response?.status ?? err.statusCode ?? ''} Api commit:`,
      err.response?.data ?? err.response?.statusText ?? err.response
    )
    throw err
  }
}
