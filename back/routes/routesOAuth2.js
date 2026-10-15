// -------------------------------------------------------------------------------------------------
// External dependencies
// -------------------------------------------------------------------------------------------------
import express from 'express'

// -------------------------------------------------------------------------------------------------
// Internal dependencies
// -------------------------------------------------------------------------------------------------
import {
  authenticateThroughAuthenticator,
  getOAuth2AuthenticatorIcon,
  getOAuth2Authenticators,
} from '../controllers/oauth2Controller.js'
import { expressErrorHandler } from '../controllers/errorHandler.js'

// -------------------------------------------------------------------------------------------------
// Routing
// -------------------------------------------------------------------------------------------------
export const oauth2Api = new express.Router()

oauth2Api.get('/authenticators', getOAuth2Authenticators)
oauth2Api.get('/authenticators/:authenticatorName', authenticateThroughAuthenticator)
oauth2Api.get('/authenticators/icons/:authenticatorName', getOAuth2AuthenticatorIcon)

oauth2Api.use((err, req, reply, next) => expressErrorHandler(err, req, reply, next))
