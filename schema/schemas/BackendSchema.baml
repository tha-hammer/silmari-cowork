// Backend Schema (Container/Wrapper)
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class BackendResponse {
  components BackendComponentSummary[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Backend Component" Slice)
// ==============================================================================

class BackendComponentSummary {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Component specification
  component_name string @description("Name of the backend component")
  component_type string @description("Component type: Service|Controller|DAO|Handler|Processor|Transformer|Validator|Adapter|Utility|Auth|Middleware|Event|Endpoint")
  description string @description("Component purpose and functionality")
  
  // Component references
  source_file string? @description("Source file path")
  dependencies string[]? @description("Dependencies on other components")
  
  @@dynamic
}

// Note: ResponseMetadata is imported from FrontendCommonSchema.baml
