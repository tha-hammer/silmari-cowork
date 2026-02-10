// Backend Adapters Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class BackendAdaptersResponse {
  adapters BackendAdapterDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Adapter" Slice)
// ==============================================================================

class BackendAdapterDefinition {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Adapter specification
  adapter_name string @description("Name of the adapter")
  adapter_type string @description("Adapter type: Database|API|MessageQueue|FileSystem|Cache|ThirdParty")
  description string @description("Adapter purpose and integration target")
  
  // Integration target
  integration_target BackendIntegrationTarget @description("External system being adapted")
  
  // Adapter interface
  interface_spec BackendAdapterInterface @description("Adapter interface specification")
  methods BackendAdapterMethod[] @description("Adapter methods")
  
  // Dependencies
  dependencies BackendAdapterDependency[] @description("Adapter dependencies")
  
  // Configuration
  configuration BackendAdapterConfiguration @description("Adapter configuration")
  connection_config BackendConnectionConfig? @description("Connection configuration")
  
  // Behavior
  error_handling ErrorHandlingStrategy[] @description("Error handling strategies")
  retry_policy BackendAdapterRetryPolicy? @description("Retry policy")
  
  @@dynamic
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class BackendIntegrationTarget {
  target_name string @description("Integration target name")
  target_type string @description("Target type: Database|REST_API|GraphQL|SOAP|gRPC|Kafka|RabbitMQ|Redis|S3|FTP")
  endpoint string? @description("Target endpoint or connection string")
  version string? @description("Target API/system version")
  communication_protocol string? @description("Communication protocol")
  @@dynamic
}

class BackendAdapterInterface {
  interface_name string @description("Interface name")
  interface_type string @description("Interface type: Synchronous|Asynchronous|Streaming|Batch")
  contract_ref string? @description("Interface contract reference")
  @@dynamic
}

class BackendAdapterMethod {
  method_name string @description("Method name")
  description string @description("Method description")
  
  // Method specification
  operation_type string @description("Operation type: Create|Read|Update|Delete|Query|Execute|Publish|Subscribe")
  parameters ParameterDefinition[] @description("Method parameters")
  return_type ReturnType @description("Return type specification")
  
  // Method behavior
  is_async bool @description("Method is asynchronous")
  timeout_seconds int? @description("Method timeout in seconds")
  
  // Target mapping
  target_operation string @description("Target system operation being called")
  request_mapping BackendRequestMapping? @description("Request mapping configuration")
  response_mapping BackendResponseMapping? @description("Response mapping configuration")
  
  @@dynamic
}

class BackendRequestMapping {
  mapping_type string @description("Mapping type: Direct|Transform|Template")
  transformation_rules string[]? @description("Transformation rules")
  request_template string? @description("Request template")
  @@dynamic
}

class BackendResponseMapping {
  mapping_type string @description("Mapping type: Direct|Transform|Extract")
  transformation_rules string[]? @description("Transformation rules")
  error_mapping BackendErrorMapping[]? @description("Error mapping rules")
  @@dynamic
}

class BackendErrorMapping {
  source_error_code string @description("Source error code/pattern")
  target_error_type string @description("Target error type")
  error_message string? @description("Mapped error message")
  @@dynamic
}

class BackendAdapterDependency {
  type string @description("Dependency type: Configuration|Logger|Metrics|Security|TransformationService")
  name string @description("Dependency name")
  required bool @description("Whether dependency is required")
  injection_method string? @description("Injection method: Constructor|Property|Method")
  @@dynamic
}

class BackendAdapterConfiguration {
  configuration_source string @description("Configuration source: Environment|File|Database|ServiceDiscovery")
  required_settings string[] @description("Required configuration settings")
  optional_settings string[]? @description("Optional configuration settings")
  supports_hot_reload bool? @description("Supports hot reload of configuration")
  @@dynamic
}

class BackendConnectionConfig {
  connection_type string @description("Connection type: Pool|Single|PerRequest")
  
  // Connection pooling
  pool_enabled bool? @description("Connection pooling enabled")
  min_connections int? @description("Minimum pool connections")
  max_connections int? @description("Maximum pool connections")
  connection_timeout_seconds int? @description("Connection timeout")
  idle_timeout_seconds int? @description("Idle connection timeout")
  
  // Connection behavior
  auto_reconnect bool? @description("Auto-reconnect on connection loss")
  keep_alive bool? @description("Keep connection alive")
  
  // Security
  ssl_enabled bool? @description("SSL/TLS enabled")
  authentication_required bool? @description("Authentication required")
  
  @@dynamic
}

class BackendAdapterRetryPolicy {
  enabled bool @description("Retry enabled")
  max_attempts int @description("Maximum retry attempts")
  backoff_strategy string @description("Backoff strategy: Fixed|Exponential|Linear")
  initial_delay_seconds int @description("Initial delay before first retry")
  max_delay_seconds int? @description("Maximum delay between retries")
  retry_on_status_codes int[]? @description("HTTP status codes that trigger retry")
  retry_on_exceptions string[]? @description("Exception types that trigger retry")
  @@dynamic
}

// Note: ResponseMetadata, ParameterDefinition, ReturnType, and ErrorHandlingStrategy 
// are imported from FrontendCommonSchema.baml
