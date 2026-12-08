import { BaseURL } from "../config/BaseURL";

export const AuthController = {
  login: `${BaseURL}/auth/login`,
  changePassword: `${BaseURL}/auth/changePassword`,
  /** POST { phoneNumber } - sends the OTP */
  forgotPassword: `${BaseURL}/auth/forgotPassword`,
  /** POST { phoneNumber, otp } */
  verifyOtp: `${BaseURL}/auth/verifyOtp`,
  /** POST { phoneNumber, otpNumber, password } */
  resetPassword: `${BaseURL}/auth/resetPassword`,
};
