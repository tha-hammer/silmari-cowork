// Backend Processors Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class BackendProcessorsResponse {
  processors ProcessorDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Processor" Slice)
// ==============================================================================

class ProcessorDefinition {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Processor specification
  processor_name string @description("Name of the processor")
  processor_type string @description("Processor type: DataProcessor|BusinessLogic|Pipeline|Aggregator|Filter|Enricher")
  description string @description("Processor purpose and responsibilities")
  
  // Processing configuration
  operations ProcessorOperation[] @description("Processing operations")
  pipeline_config ProcessorPipelineConfig? @description("Pipeline configuration if applicable")
  
  // Dependencies
  dependencies ProcessorDependency[] @description("Processor dependencies")
  
  // Input/Output specification
  input_spec ProcessorInputSpec @description("Input data specification")
  output_spec ProcessorOutputSpec @description("Output data specification")
  
  // Processing behavior
  processing_mode ProcessorMode @description("Processing mode configuration")
  error_handling ErrorHandlingStrategy[] @description("Error handling strategies")
  
  // Performance
  performance ProcessorPerformance? @description("Performance configuration")
  
  @@dynamic
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class ProcessorOperation {
  operation_name string @description("Operation name")
  operation_type string @description("Operation type: Transform|Validate|Filter|Aggregate|Enrich|Custom")
  description string @description("Operation description")
  
  // Operation specification
  execution_order int @description("Order in processing sequence")
  parameters ProcessorOperationParameter[] @description("Operation parameters")
  
  // Operation behavior
  is_critical bool @description("Operation failure causes processor to fail")
  is_reversible bool? @description("Operation can be reversed/rolled back")
  side_effects string[]? @description("Known side effects")
  
  @@dynamic
}

class ProcessorOperationParameter {
  parameter_name string @description("Parameter name")
  parameter_type string @description("Parameter type")
  required bool @description("Whether parameter is required")
  description string @description("Parameter description")
  default_value string? @description("Default value")
  validation_rules string[]? @description("Validation rules")
  @@dynamic
}

class ProcessorPipelineConfig {
  is_pipeline bool @description("Processor is a pipeline")
  stages ProcessorPipelineStage[] @description("Pipeline stages")
  parallel_execution bool? @description("Stages can execute in parallel")
  fail_fast bool? @description("Stop pipeline on first stage failure")
  @@dynamic
}

class ProcessorPipelineStage {
  stage_name string @description("Stage name")
  stage_order int @description("Stage execution order")
  description string @description("Stage description")
  processor_ref string @description("Reference to processor for this stage")
  skip_on_condition string? @description("Condition to skip this stage")
  @@dynamic
}

class ProcessorDependency {
  type string @description("Dependency type: Service|Repository|ExternalAPI|Cache|Queue")
  name string @description("Dependency name")
  required bool @description("Whether dependency is required")
  injection_method string? @description("Injection method: Constructor|Property|Method")
  @@dynamic
}

class ProcessorInputSpec {
  input_type string @description("Input data type")
  input_format string? @description("Input format: JSON|XML|CSV|Binary|Stream")
  schema_ref string? @description("Input schema reference")
  
  // Input validation
  validation_required bool @description("Input validation required")
  validation_rules string[]? @description("Input validation rules")
  
  // Input handling
  batch_processing bool? @description("Supports batch processing")
  batch_size int? @description("Batch size if applicable")
  streaming bool? @description("Supports streaming input")
  
  @@dynamic
}

class ProcessorOutputSpec {
  output_type string @description("Output data type")
  output_format string? @description("Output format: JSON|XML|CSV|Binary|Stream")
  schema_ref string? @description("Output schema reference")
  
  // Output handling
  nullable bool @description("Output can be null")
  streaming bool? @description("Supports streaming output")
  
  @@dynamic
}

class ProcessorMode {
  execution_mode string @description("Execution mode: Synchronous|Asynchronous|Scheduled|EventDriven")
  concurrency_level int? @description("Concurrency level for parallel processing")
  
  // Transaction support
  transactional bool @description("Operations are transactional")
  isolation_level string? @description("Transaction isolation level")
  
  // Idempotency
  idempotent bool @description("Processor is idempotent")
  idempotency_key_field string? @description("Field to use for idempotency checking")
  
  @@dynamic
}

class ProcessorPerformance {
  caching_enabled bool @description("Caching enabled")
  cache_strategy string? @description("Cache strategy: Input|Output|Both")
  cache_ttl_seconds int? @description("Cache TTL in seconds")
  
  // Throughput
  max_throughput_per_second int? @description("Max throughput per second")
  rate_limiting ProcessorRateLimiting? @description("Rate limiting configuration")
  
  // Resource limits
  max_memory_mb int? @description("Max memory usage in MB")
  max_execution_time_seconds int? @description("Max execution time in seconds")
  
  @@dynamic
}

class ProcessorRateLimiting {
  enabled bool @description("Rate limiting enabled")
  requests_per_minute int @description("Max requests per minute")
  burst_size int? @description("Burst size")
  @@dynamic
}

// Note: ResponseMetadata and ErrorHandlingStrategy are imported from FrontendCommonSchema.baml
