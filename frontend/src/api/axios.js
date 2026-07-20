/**
 * The single configured axios instance every API module shares.
 *
 * Two interceptors carry the behaviour the hand-rolled fetch wrappers used to
 * repeat in each file:
 *   - request:  attaches the JWT, and refuses to send a protected call at all
 *               when there is no token (pass `requireAuth: true`).
 *   - response: unwraps `response.data` and collapses every failure into an
 *               Error whose message is safe to show the user.
 */

import axios from 'axios'

import { API_URL } from '../config'
import { getToken } from './token'

const NETWORK_ERROR = 'Unable to reach the server. Please try again.'
const GENERIC_ERROR = 'Something went wrong. Please try again.'

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = getToken()

  //protected routes fail here
  if (config.requireAuth && !token) {
    throw new Error('You are not signed in.')
  }
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response.data, //unwraps the data from the axios response and returns it directly to the caller

  (error) => {
    if (!axios.isAxiosError(error)) throw error
    if (!error.response) throw new Error(NETWORK_ERROR)
    const err = new Error(error.response.data?.message || GENERIC_ERROR)
    err.status = error.response.status
    throw err
  },
)
export default api
