// Backend Controllers Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class BackendControllersResponse {
  controllers ControllerDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Controller" Slice)
// ==============================================================================

class ControllerDefinition {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Controller specification
  controller_name string @description("Name of the controller")
  controller_type string @description("Controller type: REST|GraphQL|RPC|WebSocket|Command")
  description string @description("Controller purpose and responsibilities")
  
  // Controller structure
  base_path string? @description("Base URL path for the controller")
  routes ControllerRoute[] @description("Controller routes/actions")
  dependencies ControllerDependency[] @description("Controller dependencies")
  
  // Request handling
  middleware string[]? @description("Middleware applied to all controller routes")
  authentication ControllerAuthConfig? @description("Authentication configuration")
  authorization ControllerAuthzConfig? @description("Authorization configuration")
  
  // Error handling
  error_handling ErrorHandlingStrategy[] @description("Error handling strategies")
  global_error_handler ControllerErrorHandler? @description("Global error handler config")
  
  @@dynamic
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class ControllerRoute {
  route_name string @description("Route/action name")
  http_method string @description("HTTP method: GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS")
  path string @description("Route path relative to base path")
  description string @description("Route purpose and behavior")
  
  // Request/Response spec
  parameters ControllerParameter[] @description("Route parameters")
  request_body ControllerRequestBody? @description("Request body specification")
  response_spec ControllerResponseSpec @description("Response specification")
  
  // Route configuration
  middleware string[]? @description("Route-specific middleware")
  authentication_required bool @description("Requires authentication")
  authorization_rules string[]? @description("Authorization rules/permissions")
  rate_limiting ControllerRateLimitConfig? @description("Rate limiting config")
  
  // Validation
  validation ControllerValidation? @description("Input validation configuration")
  
  @@dynamic
}

class ControllerParameter {
  name string @description("Parameter name")
  location string @description("Parameter location: path|query|header|cookie")
  type string @description("Parameter type: string|number|boolean|array|object")
  required bool @description("Whether parameter is required")
  description string @description("Parameter description")
  default_value string? @description("Default value if not provided")
  validation_rules string[]? @description("Validation rules")
  @@dynamic
}

class ControllerRequestBody {
  content_type string @description("Content type: application/json|multipart/form-data|application/xml")
  schema_type string @description("Schema type/class name")
  required bool @description("Whether body is required")
  validation_rules string[]? @description("Body validation rules")
  @@dynamic
}

class ControllerResponseSpec {
  success_status int @description("Success HTTP status code")
  success_schema string @description("Success response schema/type")
  error_responses ControllerErrorResponse[] @description("Possible error responses")
  headers ControllerResponseHeader[]? @description("Response headers")
  @@dynamic
}

class ControllerErrorResponse {
  status_code int @description("HTTP error status code")
  error_type string @description("Error type/category")
  description string @description("Error description")
  schema string? @description("Error response schema")
  @@dynamic
}

class ControllerResponseHeader {
  name string @description("Header name")
  value string @description("Header value or pattern")
  description string? @description("Header purpose")
  @@dynamic
}

class ControllerDependency {
  type string @description("Dependency type: Service|Repository|Utility|Adapter|External")
  name string @description("Dependency name")
  required bool @description("Whether dependency is required")
  injection_method string? @description("Injection method: Constructor|Property|Method")
  @@dynamic
}

class ControllerAuthConfig {
  required bool @description("Authentication required for all routes")
  schemes string[] @description("Supported auth schemes: Bearer|Basic|OAuth2|ApiKey|JWT")
  token_location string? @description("Token location: header|cookie|query")
  @@dynamic
}

class ControllerAuthzConfig {
  enabled bool @description("Authorization enabled")
  default_policy string? @description("Default authorization policy")
  role_based bool? @description("Uses role-based access control")
  permission_based bool? @description("Uses permission-based access control")
  @@dynamic
}

class ControllerErrorHandler {
  catch_all bool @description("Catches all unhandled errors")
  log_errors bool @description("Logs errors")
  return_stack_trace bool? @description("Returns stack trace in response")
  custom_error_formatter string? @description("Custom error formatter function")
  @@dynamic
}

class ControllerRateLimitConfig {
  enabled bool @description("Rate limiting enabled")
  requests_per_minute int @description("Max requests per minute")
  burst_size int? @description("Burst size for rate limiting")
  key_strategy string? @description("Rate limit key strategy: IP|User|Session|Global")
  @@dynamic
}

class ControllerValidation {
  enabled bool @description("Validation enabled")
  validate_headers bool? @description("Validate request headers")
  validate_params bool? @description("Validate path/query parameters")
  validate_body bool? @description("Validate request body")
  abort_early bool? @description("Stop validation on first error")
  @@dynamic
}

// Note: ResponseMetadata and ErrorHandlingStrategy are imported from FrontendCommonSchema.baml
