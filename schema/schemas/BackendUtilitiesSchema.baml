// Backend Utilities Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class BackendUtilitiesResponse {
  utilities BackendUtilityDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Utility" Slice)
// ==============================================================================

class BackendUtilityDefinition {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Utility specification
  utility_name string @description("Name of the utility")
  utility_type string @description("Utility type: Helper|Formatter|Parser|Generator|Converter|Calculator|Logger")
  description string @description("Utility purpose and functionality")
  
  // Utility functions
  functions BackendUtilityFunction[] @description("Utility functions")
  
  // Module information
  module_info BackendUtilityModuleInfo @description("Module/package information")
  
  // Dependencies
  dependencies BackendUtilityDependency[] @description("Utility dependencies")
  
  // Usage characteristics
  usage_characteristics BackendUtilityUsage @description("Usage characteristics")
  
  @@dynamic
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class BackendUtilityFunction {
  function_name string @description("Function name")
  description string @description("Function description")
  
  // Function signature
  parameters BackendUtilityParameter[] @description("Function parameters")
  return_type BackendUtilityReturnType @description("Return type")
  
  // Function characteristics
  is_pure bool @description("Function is pure (no side effects)")
  is_static bool @description("Function is static")
  is_async bool @description("Function is asynchronous")
  
  // Error handling
  throws_errors bool? @description("Function can throw errors")
  error_types string[]? @description("Types of errors thrown")
  
  @@dynamic
}

class BackendUtilityParameter {
  parameter_name string @description("Parameter name")
  parameter_type string @description("Parameter type")
  required bool @description("Whether parameter is required")
  description string @description("Parameter description")
  default_value string? @description("Default value")
  validation_rules string[]? @description("Validation rules")
  @@dynamic
}

class BackendUtilityReturnType {
  return_type string @description("Return type")
  nullable bool @description("Return value can be null")
  is_array bool @description("Return value is array")
  description string? @description("Return value description")
  @@dynamic
}

class BackendUtilityModuleInfo {
  module_name string @description("Module/package name")
  module_type string @description("Module type: Class|StaticClass|Namespace|Module|Package")
  exports string[] @description("Exported functions/classes")
  imports BackendUtilityImport[]? @description("Imported dependencies")
  
  // Module characteristics
  is_singleton bool? @description("Module is singleton")
  is_stateless bool? @description("Module is stateless")
  
  @@dynamic
}

class BackendUtilityImport {
  import_source string @description("Import source (package/module name)")
  imported_items string[] @description("Imported items")
  import_type string @description("Import type: Named|Default|Namespace|Dynamic")
  @@dynamic
}

class BackendUtilityDependency {
  type string @description("Dependency type: Library|Framework|Utility|ExternalPackage")
  name string @description("Dependency name")
  required bool @description("Whether dependency is required")
  version string? @description("Dependency version")
  @@dynamic
}

class BackendUtilityUsage {
  scope string @description("Usage scope: Global|Domain|Feature|Internal")
  frequency string @description("Usage frequency: VeryHigh|High|Medium|Low")
  
  // Performance characteristics
  performance_critical bool @description("Utility is performance-critical")
  cacheable bool? @description("Results are cacheable")
  
  // Thread safety
  thread_safe bool @description("Utility is thread-safe")
  reentrant bool? @description("Utility is reentrant")
  
  @@dynamic
}

// Note: ResponseMetadata is imported from FrontendCommonSchema.baml
