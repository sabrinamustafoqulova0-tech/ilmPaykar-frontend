import api from './client'
import { OTPRequest, OTPVerify, TokenPair, MeResponse } from '../types/auth'

export const authApi = {
  requestOtp: (data: OTPRequest) =>
    api.post('/auth/request-otp', data).then(r => r.data),

  verifyOtp: (data: OTPVerify): Promise<TokenPair> =>
    api.post('/auth/verify-otp', data).then(r => r.data),

  refresh: (refresh_token: string): Promise<TokenPair> =>
    api.post('/auth/refresh', { refresh_token }).then(r => r.data),

  me: (): Promise<MeResponse> =>
    api.get('/auth/me').then(r => r.data),
}
