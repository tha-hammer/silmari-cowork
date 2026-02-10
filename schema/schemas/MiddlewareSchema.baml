// Middleware Schema (Container/Wrapper)
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class MiddlewareResponse {
  components MiddlewareComponentSummary[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Middleware Component" Slice)
// ==============================================================================

class MiddlewareComponentSummary {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Component specification
  component_name string @description("Name of the middleware component")
  component_type string @description("Component type: Interceptor|Observer|Policy|RateLimiting|RateLimit")
  description string @description("Component purpose and functionality")
  
  // Component references
  source_file string? @description("Source file path")
  dependencies string[]? @description("Dependencies on other components")
  execution_order int? @description("Order of execution in middleware chain")
  
  @@dynamic
}

// ==============================================================================
// SHARED TYPES (kept for backward compatibility)
// ==============================================================================

class MiddlewareMetadata {
  version string
  author string?
  created_at string
  updated_at string?
  tags string[]?
  @@dynamic
}

class MiddlewareDependency {
  dependency_name string
  dependency_type string  // service|utility|validator|adapter
  required bool
  version string?
  @@dynamic
}

// Note: ResponseMetadata is imported from FrontendCommonSchema.baml
