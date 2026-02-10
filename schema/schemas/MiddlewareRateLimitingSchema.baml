// Migrated from /home/maceo/Dev/CodeWriter5/code-writer/src2/schemas/v2/middleware/rate_limiting.schema.json
// Original JSON schema title: Middleware Rate Limiting Schema
// Migration date: 2025-09-30T20:45:46.071499
// Enhanced date: 2025-10-07 - BAML SAP Integration

// Middleware Rate Limiting Response Schema
class MiddlewareRateLimitingResponse {
  rate_limiters RateLimiterDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class RateLimiterDefinition {
  function_id string
  acceptance_criteria_id string
  limiter_name string
  algorithm string  // token_bucket|leaky_bucket|fixed_window|sliding_window
  scope string  // global|user|ip|api_key|endpoint
  limits RateLimitConfig
  burst_handling BurstConfig
  storage_backend string  // memory|redis|database
  exceeded_action string  // reject|queue|throttle
  dependencies string[]
  description string
  path string
  @@dynamic
}

class RateLimitConfig {
  requests_per_second int?
  requests_per_minute int?
  requests_per_hour int?
  requests_per_day int?
  @@dynamic
}

class BurstConfig {
  burst_capacity int
  burst_duration_ms int
  burst_strategy string  // allow|reject|queue
  @@dynamic
}

// Legacy classes kept for backward compatibility
class MiddlewareRateLimitingSchemaInterceptors {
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

class MiddlewareRateLimitingSchemaMiddleware {
  @@dynamic
  interceptors map<string, string>?
}

class MiddlewareRateLimitingSchema {
  @@dynamic
  middleware MiddlewareRateLimitingSchemaMiddleware?
}
