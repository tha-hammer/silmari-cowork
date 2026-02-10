// Migrated from /home/maceo/Dev/CodeWriter5/code-writer/src2/schemas/v2/middleware/rate_limit.schema.json
// Original JSON schema title: Middleware Rate Limit Schema
// Migration date: 2025-09-30T20:45:46.071341
// DEPRECATED: Use MiddlewareRateLimitingSchema instead
// Enhanced date: 2025-10-07 - Marked as deprecated

// DEPRECATED: Use MiddlewareRateLimitingResponse instead
// This schema is kept for backward compatibility only
class MiddlewareRateLimitResponse {
  rate_limiters RateLimiterDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// Note: RateLimiterDefinition is defined in MiddlewareRateLimitingSchema.baml
// Note: ResponseMetadata is defined in MiddlewareInterceptorsSchema.baml

// Legacy classes kept for backward compatibility
class MiddlewareRateLimitSchemaInterceptors {
  @@dynamic
  function_id string?
  acceptance_criteria_id string?
  type string?
  base_interface string?
  exports string[]?
  imports map<string, string>?
  dependencies string[]?
  description string?
  path string?
  function_definition string?
  execution_stage string?
  priority string?
  conditions string?
  actions string?
}

class MiddlewareRateLimitSchemaMiddleware {
  @@dynamic
  interceptors map<string, string>?
}

class MiddlewareRateLimitSchema {
  @@dynamic
  middleware MiddlewareRateLimitSchemaMiddleware?
}
