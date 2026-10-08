// -------------------------------------------------------------------------------------------------
// External dependencies
// -------------------------------------------------------------------------------------------------
import express from 'express'

// -------------------------------------------------------------------------------------------------
// Internal dependencies
// -------------------------------------------------------------------------------------------------
import { getOAuth2AuthenticatorIcon, getOAuth2Authenticators } from '../controllers/oauth2Controller.js'
import { expressErrorHandler } from '../controllers/errorHandler.js'

// -------------------------------------------------------------------------------------------------
// Routing
// -------------------------------------------------------------------------------------------------
export const oauth2Api = new express.Router()

oauth2Api.get('/authenticators', getOAuth2Authenticators)
oauth2Api.get('/authenticators/icons/:authenticator-name', getOAuth2AuthenticatorIcon)

oauth2Api.use((err, req, reply, next) => expressErrorHandler(err, req, reply, next))
