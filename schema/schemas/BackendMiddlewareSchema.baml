// Backend Middleware Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class BackendMiddlewareResponse {
  middleware BackendMiddlewareDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Middleware" Slice)
// ==============================================================================

class BackendMiddlewareDefinition {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Middleware specification
  middleware_name string @description("Name of the middleware")
  middleware_type string @description("Middleware type: Authentication|Authorization|Logging|ErrorHandling|Validation|RateLimiting|CORS|Compression|Caching")
  description string @description("Middleware purpose and behavior")
  
  // Execution configuration
  execution_order int @description("Middleware execution order (lower executes first)")
  execution_phase string @description("Execution phase: PreProcessing|Processing|PostProcessing|ErrorHandling")
  
  // Scope
  scope BackendMiddlewareScope @description("Middleware scope configuration")
  
  // Conditions
  conditions BackendMiddlewareCondition[]? @description("Conditions for middleware execution")
  
  // Handler configuration
  handler_config BackendMiddlewareHandler @description("Handler configuration")
  
  // Dependencies
  dependencies BackendMiddlewareDependency[] @description("Middleware dependencies")
  
  // Error handling
  error_handling ErrorHandlingStrategy[] @description("Error handling strategies")
  
  @@dynamic
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class BackendMiddlewareScope {
  scope_type string @description("Scope type: Global|Route|Controller|Method|Group")
  applies_to string[]? @description("Specific routes/controllers this middleware applies to")
  excludes string[]? @description("Routes/controllers to exclude")
  http_methods string[]? @description("HTTP methods this middleware applies to")
  @@dynamic
}

class BackendMiddlewareCondition {
  condition_type string @description("Condition type: Path|Method|Header|Query|Body|IPAddress|UserRole|Custom")
  operator string @description("Operator: Equals|NotEquals|Contains|Matches|In|NotIn")
  value string @description("Condition value")
  negate bool? @description("Negate condition result")
  @@dynamic
}

class BackendMiddlewareHandler {
  handler_function string @description("Handler function name")
  handler_type string @description("Handler type: Sync|Async|Stream")
  
  // Handler behavior
  short_circuit bool @description("Stop pipeline execution if handler returns false")
  modify_request bool? @description("Handler can modify request")
  modify_response bool? @description("Handler can modify response")
  
  // Timing
  timeout_seconds int? @description("Handler timeout in seconds")
  
  @@dynamic
}

class BackendMiddlewareDependency {
  type string @description("Dependency type: Service|Repository|Configuration|Logger|Cache")
  name string @description("Dependency name")
  required bool @description("Whether dependency is required")
  injection_method string? @description("Injection method: Constructor|Property|Method")
  @@dynamic
}

// Note: ResponseMetadata and ErrorHandlingStrategy are imported from FrontendCommonSchema.baml
