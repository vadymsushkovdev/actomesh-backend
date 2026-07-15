export enum AuthErrorCode {
  INCORRECT_LOGIN_OR_PASSWORD = 'auth.error.incorrect_login_or_password',
  UNAUTHORIZED = 'auth.error.unauthorized',
  REFRESH_TOKEN_MUST_BE_STRING = 'auth.error.refresh_token.not_string',
  REFRESH_TOKEN_REQUIRED = 'auth.error.refresh_token.required',
}
