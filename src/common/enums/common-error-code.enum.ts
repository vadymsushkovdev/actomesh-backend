export enum CommonErrorCode {
  TOO_MANY_REQUESTS = 'common.error.too_many_requests',
  AUTH_PROVIDER_EXCEPTION = 'common.error.auth.provider_exception',
  CONFIRM_CODE_MISMATCH = 'common.error.confirm_code.mismatch',
  CONFIRM_CODE_LIMIT_EXCEEDED = 'common.error.confirm_code.limit_exceeded',
  PAGINATION_LIMIT_MUST_BE_NUMBER = 'common.error.pagination.limit.must_be_number',
  PAGINATION_LIMIT_MIN = 'common.error.pagination.limit.min',
  PAGINATION_LIMIT_MAX = 'common.error.pagination.limit.max',
  PAGINATION_OFFSET_MUST_BE_NUMBER = 'common.error.pagination.offset.must_be_number',
  PAGINATION_OFFSET_MIN = 'common.error.pagination.offset.min',
}
