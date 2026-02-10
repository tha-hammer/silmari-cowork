// Backend Transformers Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class BackendTransformersResponse {
  transformers TransformerDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Transformer" Slice)
// ==============================================================================

class TransformerDefinition {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Transformer specification
  transformer_name string @description("Name of the transformer")
  transformer_type string @description("Transformer type: DataMapper|FormatConverter|Normalizer|Aggregator|Splitter|Enricher")
  description string @description("Transformer purpose and behavior")
  
  // Input/Output specification
  input_spec TransformerInputSpec @description("Input data specification")
  output_spec TransformerOutputSpec @description("Output data specification")
  
  // Transformation rules
  transformation_rules TransformationRule[] @description("Transformation rules")
  mapping_config TransformerMappingConfig? @description("Field mapping configuration")
  
  // Dependencies
  dependencies TransformerDependency[] @description("Transformer dependencies")
  
  // Behavior
  behavior TransformerBehavior @description("Transformer behavior configuration")
  validation TransformerValidation? @description("Validation configuration")
  error_handling ErrorHandlingStrategy[] @description("Error handling strategies")
  
  @@dynamic
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class TransformerInputSpec {
  input_type string @description("Input data type")
  input_format string @description("Input format: JSON|XML|CSV|Protobuf|Binary|Custom")
  schema_ref string? @description("Input schema reference")
  
  // Input characteristics
  nullable bool @description("Input can be null")
  is_array bool @description("Input is array")
  nested_depth int? @description("Maximum nested depth")
  
  // Validation
  validate_structure bool? @description("Validate input structure")
  required_fields string[]? @description("Required fields in input")
  
  @@dynamic
}

class TransformerOutputSpec {
  output_type string @description("Output data type")
  output_format string @description("Output format: JSON|XML|CSV|Protobuf|Binary|Custom")
  schema_ref string? @description("Output schema reference")
  
  // Output characteristics
  nullable bool @description("Output can be null")
  is_array bool @description("Output is array")
  
  @@dynamic
}

class TransformationRule {
  rule_name string @description("Rule name")
  rule_type string @description("Rule type: FieldMap|Compute|Aggregate|Filter|Enrich|Custom")
  description string @description("Rule description")
  
  // Rule specification
  source_path string? @description("Source field path (JSON path notation)")
  target_path string @description("Target field path")
  
  // Transformation logic
  operation string @description("Operation: Copy|Convert|Calculate|Concat|Split|Lookup|Default")
  operation_params TransformationOperationParams? @description("Operation parameters")
  
  // Conditions
  condition string? @description("Condition for applying rule")
  default_value string? @description("Default value if source is null/missing")
  
  @@dynamic
}

class TransformationOperationParams {
  function_name string? @description("Function to apply")
  parameters map<string, string>? @description("Function parameters")
  lookup_table string? @description("Lookup table reference")
  format_pattern string? @description("Format pattern for conversion")
  @@dynamic
}

class TransformerMappingConfig {
  mapping_type string @description("Mapping type: OneToOne|OneToMany|ManyToOne|Hierarchical|Flatten")
  preserve_unknown_fields bool @description("Preserve fields not in mapping")
  strict_mode bool @description("Fail on unmapped required fields")
  case_sensitivity bool @description("Field name case sensitivity")
  @@dynamic
}

class TransformerDependency {
  type string @description("Dependency type: LookupService|ValidationService|ExternalAPI|ReferenceData")
  name string @description("Dependency name")
  required bool @description("Whether dependency is required")
  injection_method string? @description("Injection method: Constructor|Property|Method")
  @@dynamic
}

class TransformerBehavior {
  execution_mode string @description("Execution mode: Synchronous|Asynchronous|Streaming")
  bidirectional bool @description("Supports bidirectional transformation")
  reversible bool @description("Transformation can be reversed")
  
  // Performance
  batch_processing bool @description("Supports batch processing")
  batch_size int? @description("Batch size for batch processing")
  
  // Caching
  cacheable bool @description("Results can be cached")
  cache_key_strategy string? @description("Cache key generation strategy")
  
  // Idempotency
  idempotent bool @description("Transformation is idempotent")
  
  @@dynamic
}

class TransformerValidation {
  validate_input bool @description("Validate input before transformation")
  validate_output bool @description("Validate output after transformation")
  
  // Validation rules
  input_validation_rules TransformerValidationRule[]? @description("Input validation rules")
  output_validation_rules TransformerValidationRule[]? @description("Output validation rules")
  
  // Behavior on validation failure
  fail_on_validation_error bool @description("Fail transformation on validation error")
  
  @@dynamic
}

class TransformerValidationRule {
  rule_type string @description("Validation type: Required|Type|Range|Pattern|Custom")
  field_path string @description("Field path to validate")
  constraint string? @description("Validation constraint")
  error_message string @description("Validation error message")
  @@dynamic
}

// Note: ResponseMetadata and ErrorHandlingStrategy are imported from FrontendCommonSchema.baml
