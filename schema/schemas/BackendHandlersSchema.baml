// Backend Handlers Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class BackendHandlersResponse {
  handlers HandlerDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Handler" Slice)
// ==============================================================================

class HandlerDefinition {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Handler specification
  handler_name string @description("Name of the handler")
  handler_type string @description("Handler type: Event|Command|Message|Request|Job|Webhook")
  description string @description("Handler purpose and responsibilities")
  
  // Trigger configuration
  trigger HandlerTrigger @description("What triggers this handler")
  
  // Handler logic
  processing_steps HandlerProcessingStep[] @description("Handler processing steps")
  dependencies HandlerDependency[] @description("Handler dependencies")
  
  // Execution configuration
  execution_mode HandlerExecutionMode @description("Handler execution configuration")
  retry_policy HandlerRetryPolicy? @description("Retry policy for failures")
  timeout_config HandlerTimeoutConfig? @description("Timeout configuration")
  
  // Error handling
  error_handling ErrorHandlingStrategy[] @description("Error handling strategies")
  dead_letter_config HandlerDeadLetterConfig? @description("Dead letter queue config")
  
  // Monitoring
  monitoring HandlerMonitoring? @description("Monitoring and observability")
  
  @@dynamic
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class HandlerTrigger {
  trigger_type string @description("Trigger type: Event|Queue|HTTP|Schedule|Stream|Database")
  trigger_source string @description("Trigger source (e.g., queue name, event name, endpoint path)")
  trigger_pattern string? @description("Trigger pattern or filter")
  
  // Event-specific
  event_names string[]? @description("Event names that trigger this handler")
  event_filters HandlerEventFilter[]? @description("Event filters")
  
  // Queue-specific
  queue_name string? @description("Queue name if queue-triggered")
  batch_size int? @description("Batch size for queue processing")
  
  // Schedule-specific
  schedule_cron string? @description("Cron expression for scheduled handlers")
  schedule_interval_seconds int? @description("Interval in seconds for scheduled handlers")
  
  @@dynamic
}

class HandlerEventFilter {
  field_path string @description("JSON path to field in event")
  operator string @description("Filter operator: equals|contains|matches|greaterThan|lessThan")
  value string @description("Filter value")
  @@dynamic
}

class HandlerProcessingStep {
  step_name string @description("Processing step name")
  step_order int @description("Step execution order")
  description string @description("Step description")
  
  // Step configuration
  step_type string @description("Step type: Validation|Transform|Persist|Notify|Invoke|Custom")
  handler_function string @description("Function/method that executes this step")
  
  // Flow control
  is_critical bool @description("Step failure causes handler to fail")
  skip_on_condition string? @description("Condition to skip this step")
  
  @@dynamic
}

class HandlerDependency {
  type string @description("Dependency type: Service|Repository|Queue|ExternalAPI|Cache")
  name string @description("Dependency name")
  required bool @description("Whether dependency is required")
  injection_method string? @description("Injection method: Constructor|Property|Method")
  @@dynamic
}

class HandlerExecutionMode {
  mode string @description("Execution mode: Synchronous|Asynchronous|Parallel|Sequential")
  concurrency_limit int? @description("Max concurrent executions")
  priority int? @description("Handler priority (higher = more priority)")
  idempotent bool @description("Handler is idempotent")
  @@dynamic
}

class HandlerRetryPolicy {
  enabled bool @description("Retry enabled")
  max_attempts int @description("Maximum retry attempts")
  backoff_strategy string @description("Backoff strategy: Fixed|Exponential|Linear")
  initial_delay_seconds int @description("Initial delay before first retry")
  max_delay_seconds int? @description("Maximum delay between retries")
  retry_on_errors string[]? @description("Error types that trigger retry")
  @@dynamic
}

class HandlerTimeoutConfig {
  enabled bool @description("Timeout enabled")
  timeout_seconds int @description("Timeout in seconds")
  timeout_action string @description("Action on timeout: Fail|Retry|Ignore")
  @@dynamic
}

class HandlerDeadLetterConfig {
  enabled bool @description("Dead letter queue enabled")
  queue_name string @description("Dead letter queue name")
  max_failures_before_dlq int @description("Max failures before moving to DLQ")
  include_original_message bool @description("Include original message in DLQ")
  include_error_details bool @description("Include error details in DLQ")
  @@dynamic
}

class HandlerMonitoring {
  logging_enabled bool @description("Logging enabled")
  metrics_enabled bool @description("Metrics collection enabled")
  tracing_enabled bool @description("Distributed tracing enabled")
  log_level string? @description("Log level: DEBUG|INFO|WARN|ERROR")
  
  // Metrics
  track_execution_time bool? @description("Track execution time")
  track_success_rate bool? @description("Track success rate")
  track_throughput bool? @description("Track throughput")
  
  @@dynamic
}

// Note: ResponseMetadata and ErrorHandlingStrategy are imported from FrontendCommonSchema.baml
