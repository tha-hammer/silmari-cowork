// Backend Validators Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class BackendValidatorsResponse {
  validators BackendValidatorDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Validator" Slice)
// ==============================================================================

class BackendValidatorDefinition {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Validator specification
  validator_name string @description("Name of the validator")
  validator_type string @description("Validator type: Schema|Business|Security|Data|Custom")
  description string @description("Validator purpose and validation rules")
  
  // Validation scope
  applies_to BackendValidationScope @description("What this validator applies to")
  
  // Validation rules
  rules BackendValidationRuleSpec[] @description("Validation rules")
  
  // Dependencies
  dependencies BackendValidatorDependency[] @description("Validator dependencies")
  
  // Behavior
  behavior BackendValidatorBehavior @description("Validator behavior configuration")
  error_handling ErrorHandlingStrategy[] @description("Error handling strategies")
  
  @@dynamic
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class BackendValidationScope {
  scope_type string @description("Scope type: Input|Output|Entity|Field|Method|Request|Response")
  target_types string[] @description("Target type names this validator applies to")
  execution_phase string @description("Execution phase: PreProcessing|Processing|PostProcessing")
  @@dynamic
}

class BackendValidationRuleSpec {
  rule_name string @description("Validation rule name")
  rule_type string @description("Rule type: Required|Type|Range|Pattern|Length|Custom|Business")
  description string @description("Rule description")
  
  // Rule specification
  field_path string? @description("Field path for field-level validation")
  condition BackendValidationCondition @description("Validation condition")
  
  // Error reporting
  error_message string @description("Error message when validation fails")
  error_code string? @description("Error code for programmatic handling")
  severity string @description("Severity: Error|Warning|Info")
  
  // Behavior
  stop_on_failure bool @description("Stop validation on this rule failure")
  
  @@dynamic
}

class BackendValidationCondition {
  condition_type string @description("Condition type: Equals|NotEquals|GreaterThan|LessThan|InRange|Matches|Custom")
  operator string? @description("Comparison operator")
  value string? @description("Expected value")
  min_value string? @description("Minimum value for range checks")
  max_value string? @description("Maximum value for range checks")
  pattern string? @description("Regex pattern for pattern matching")
  custom_expression string? @description("Custom validation expression")
  @@dynamic
}

class BackendValidatorDependency {
  type string @description("Dependency type: Repository|Service|ExternalValidator|ReferenceData")
  name string @description("Dependency name")
  required bool @description("Whether dependency is required")
  injection_method string? @description("Injection method: Constructor|Property|Method")
  @@dynamic
}

class BackendValidatorBehavior {
  execution_mode string @description("Execution mode: Synchronous|Asynchronous")
  fail_fast bool @description("Stop on first validation failure")
  
  // Validation aggregation
  collect_all_errors bool @description("Collect all validation errors before failing")
  max_errors int? @description("Maximum errors to collect")
  
  // Caching
  cacheable bool @description("Validation results can be cached")
  cache_key_strategy string? @description("Cache key generation strategy")
  cache_ttl_seconds int? @description("Cache TTL in seconds")
  
  // Context
  contextual bool @description("Validation depends on context")
  context_fields string[]? @description("Context fields required for validation")
  
  @@dynamic
}

// Note: ResponseMetadata and ErrorHandlingStrategy are imported from FrontendCommonSchema.baml
