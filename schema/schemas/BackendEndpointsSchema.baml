// Backend Endpoints Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-11 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class BackendEndpointsResponse {
  endpoints EndpointDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Endpoint" Slice)
// ==============================================================================

class EndpointDefinition {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Endpoint specification
  endpoint_name string @description("Display name for the endpoint")
  method string @description("HTTP method: GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS")
  path string @description("URL path with parameter placeholders, e.g., /api/users/:id")
  
  // Rich typed specifications (not generic maps!)
  parameters EndpointParameters @description("Request parameters specification")
  responses EndpointResponses @description("Response specifications by status code")
  
  // Additional details
  middleware string[] @description("Middleware applied to this endpoint")
  authentication AuthenticationRequirement? @description("Authentication requirements")
  authorization AuthorizationRequirement? @description("Authorization requirements")
  rate_limiting RateLimitConfig? @description("Rate limiting configuration")
  
  description string @description("Clear endpoint purpose and behavior description")
  
  @@dynamic
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class EndpointParameters {
  path ParameterSpec[] @description("Path parameters (e.g., :id in /users/:id)")
  query ParameterSpec[] @description("Query string parameters")
  body BodyParameterSpec? @description("Request body specification")
  headers ParameterSpec[]? @description("Required headers")
  @@dynamic
}

class ParameterSpec {
  name string @description("Parameter name")
  type string @description("Data type: string|number|boolean|array|object")
  required bool @description("Whether parameter is required")
  description string @description("Parameter purpose and constraints")
  validation ValidationRule[]? @description("Validation rules")
  example string? @description("Example value")
  @@dynamic
}

class BodyParameterSpec {
  content_type string @description("Content-Type: application/json|multipart/form-data|application/xml")
  schema ParameterSpec[] @description("Body schema fields")
  required bool @description("Whether body is required")
  example string? @description("Example JSON body")
  @@dynamic
}

class EndpointResponses {
  success SuccessResponse[] @description("Success responses (2xx)")
  error ErrorResponse[] @description("Error responses (4xx, 5xx)")
  @@dynamic
}

class SuccessResponse {
  status_code int @description("HTTP status code: 200|201|204")
  description string @description("Response description")
  schema ResponseSchema? @description("Response body schema")
  headers ResponseHeader[]? @description("Response headers")
  @@dynamic
}

class ErrorResponse {
  status_code int @description("HTTP status code: 400|401|403|404|422|500")
  description string @description("Error description")
  schema ResponseSchema? @description("Error response schema")
  @@dynamic
}

class ResponseSchema {
  type string @description("Response type: object|array|string")
  fields ResponseField[] @description("Response fields")
  @@dynamic
}

class ResponseField {
  name string
  type string
  description string
  nullable bool?
  @@dynamic
}

class ResponseHeader {
  name string
  value string
  description string?
  @@dynamic
}

class AuthenticationRequirement {
  required bool
  schemes string[] @description("Supported schemes: Bearer|Basic|OAuth2|ApiKey")
  @@dynamic
}

class AuthorizationRequirement {
  required bool
  roles string[]? @description("Required roles")
  permissions string[]? @description("Required permissions")
  @@dynamic
}

// Note: ResponseMetadata, ValidationRule, and RateLimitConfig are imported from shared schemas
