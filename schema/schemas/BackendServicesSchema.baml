// Backend Services Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class BackendServicesResponse {
  services BackendServiceDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Service" Slice)
// ==============================================================================

class BackendServiceDefinition {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Service specification
  service_name string @description("Name of the backend service")
  service_type string @description("Service type: Business|Data|Integration|Utility|Domain")
  description string @description("Clear service purpose and responsibilities")
  
  // Service structure
  methods BackendServiceMethod[] @description("Service methods/operations")
  dependencies BackendServiceDependency[] @description("Service dependencies")
  
  // Configuration
  lifecycle BackendServiceLifecycle @description("Service lifecycle configuration")
  error_handling ErrorHandlingStrategy[] @description("Error handling strategies")
  
  // Optional details
  transactions BackendTransactionConfig? @description("Transaction management")
  caching BackendCachingConfig? @description("Caching configuration")
  monitoring BackendMonitoringConfig? @description("Monitoring and observability")
  
  @@dynamic
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class BackendServiceMethod {
  method_name string @description("Method name")
  description string @description("Method purpose and behavior")
  parameters ParameterDefinition[] @description("Method parameters")
  return_type ReturnType @description("Return type specification")
  is_async bool @description("Whether method is asynchronous")
  
  // Method characteristics
  authorization_required bool @description("Requires authorization check")
  validation BackendValidationRule[]? @description("Input validation rules")
  side_effects string[]? @description("Known side effects")
  idempotent bool? @description("Whether method is idempotent")
  
  @@dynamic
}

class BackendServiceDependency {
  type string @description("Dependency type: Service|Repository|Adapter|Utility|External")
  name string @description("Dependency name")
  required bool @description("Whether dependency is required")
  injection_method string? @description("Dependency injection method: Constructor|Property|Method")
  @@dynamic
}

class BackendServiceLifecycle {
  instantiation string @description("Instantiation strategy: Singleton|Transient|Scoped|PerRequest")
  initialization_required bool @description("Requires explicit initialization")
  disposal_required bool @description("Requires explicit disposal/cleanup")
  initialization_order int? @description("Initialization priority order")
  @@dynamic
}

class BackendTransactionConfig {
  supports_transactions bool @description("Service supports transactions")
  isolation_level string? @description("Transaction isolation: ReadUncommitted|ReadCommitted|RepeatableRead|Serializable")
  timeout_seconds int? @description("Transaction timeout in seconds")
  rollback_on_error bool? @description("Auto-rollback on error")
  @@dynamic
}

class BackendCachingConfig {
  enabled bool @description("Caching enabled")
  cache_type string? @description("Cache type: Memory|Redis|Distributed|Database")
  ttl_seconds int? @description("Time to live in seconds")
  cache_key_strategy string? @description("Cache key generation strategy")
  invalidation_strategy string? @description("Cache invalidation strategy")
  @@dynamic
}

class BackendMonitoringConfig {
  logging_enabled bool @description("Logging enabled")
  metrics_enabled bool @description("Metrics collection enabled")
  tracing_enabled bool @description("Distributed tracing enabled")
  log_level string? @description("Log level: DEBUG|INFO|WARN|ERROR")
  @@dynamic
}

class BackendValidationRule {
  rule_type string @description("Validation type: Required|Range|Pattern|Custom")
  parameter_name string @description("Parameter being validated")
  constraint string? @description("Validation constraint")
  error_message string @description("Validation error message")
  @@dynamic
}

// Note: ResponseMetadata, ParameterDefinition, ReturnType, ErrorHandlingStrategy 
// are imported from FrontendCommonSchema.baml
