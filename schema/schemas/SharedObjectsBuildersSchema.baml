// Shared Objects Builders Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class SharedObjectsBuildersResponse {
  builders SharedBuilderDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Shared Builder" Slice)
// ==============================================================================

class SharedBuilderDefinition {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Builder specification
  builder_name string @description("Name of the builder")
  target_type string @description("Type of object being built")
  description string @description("Builder purpose and functionality")
  
  // Builder pattern
  pattern_type string @description("Pattern type: FluentBuilder|StepBuilder|TelescapingConstructor|GenericBuilder")
  fluent_interface bool @description("Uses fluent interface")
  
  // Builder methods
  methods SharedBuilderMethod[] @description("Builder methods")
  
  // Validation
  validation SharedBuilderValidation? @description("Validation configuration")
  
  // Immutability
  immutability SharedBuilderImmutability @description("Immutability configuration")
  
  @@dynamic
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class SharedBuilderMethod {
  method_name string @description("Method name")
  method_type string @description("Method type: Setter|Validator|Builder|Finalize")
  description string @description("Method description")
  
  // Method signature
  parameters SharedBuilderParameter[] @description("Method parameters")
  return_type string @description("Return type")
  
  // Fluent interface
  returns_builder bool @description("Returns builder instance for chaining")
  is_terminal bool? @description("Terminal method that returns final object")
  
  @@dynamic
}

class SharedBuilderParameter {
  parameter_name string @description("Parameter name")
  parameter_type string @description("Parameter type")
  required bool @description("Whether parameter is required")
  default_value string? @description("Default value")
  @@dynamic
}

class SharedBuilderValidation {
  validate_on_build bool @description("Validate when build() is called")
  validate_on_set bool? @description("Validate each setter call")
  validation_rules string[]? @description("Validation rules")
  @@dynamic
}

class SharedBuilderImmutability {
  built_object_immutable bool @description("Built object is immutable")
  builder_reusable bool? @description("Builder can be reused after build")
  @@dynamic
}

// Note: ResponseMetadata is imported from FrontendCommonSchema.baml
