// Migrated from /home/maceo/Dev/CodeWriter5/code-writer/src2/schemas/v2/middleware/interceptors.schema.json
// Original JSON schema title: Middleware Interceptors Schema
// Migration date: 2025-09-30T20:45:46.070748
// Enhanced date: 2025-10-07 - BAML SAP Integration

// Middleware Interceptors Response Schema
class MiddlewareInterceptorsResponse {
  interceptors InterceptorDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class InterceptorDefinition {
  function_id string
  acceptance_criteria_id string
  interceptor_name string
  type string  // request|response|execution|validation
  execution_order int
  pattern string  // before|after|around|async|conditional
  conditions ConditionDefinition
  actions map<string, ActionDefinition>
  error_handling ErrorHandlingStrategy
  dependencies string[]
  description string
  path string
  @@dynamic
}

class ConditionDefinition {
  trigger string
  parameters map<string, string>
  logic string
  @@dynamic
}

class ActionDefinition {
  type string  // transform|validate|log|cache|security
  implementation string
  parameters map<string, string>
  side_effects string[]
  @@dynamic
}

// Note: ErrorHandlingStrategy and ResponseMetadata are defined in FrontendCommonSchema.baml

// Legacy classes kept for backward compatibility
class MiddlewareInterceptorsSchemaInterceptor {
  @@dynamic
  name string
  execution_stage string
  conditions map<string, string>[]?
  parameters map<string, string>?
  description string?
}

class MiddlewareInterceptorsSchemaMiddleware {
  @@dynamic
  interceptors map<string, string>?
}

class MiddlewareInterceptorsSchema {
  @@dynamic
  middleware MiddlewareInterceptorsSchemaMiddleware?
}
