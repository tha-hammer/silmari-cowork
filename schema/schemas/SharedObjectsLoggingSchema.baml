// Shared Objects Logging Response Schema
// Migrated: 2025-10-12 - Response pattern with rich types

class SharedObjectsLoggingResponse {
  loggers SharedLoggerDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedLoggerDefinition {
  function_id string
  acceptance_criteria_id string
  logger_name string
  logger_type string @description("Type: ConsoleLogger|FileLogger|RemoteLogger|StructuredLogger")
  description string
  
  log_level string @description("Level: DEBUG|INFO|WARN|ERROR|FATAL")
  output_format string? @description("Format: JSON|Text|Structured")
  
  configuration SharedLoggerConfig
  @@dynamic
}

class SharedLoggerConfig {
  enable_timestamps bool
  enable_stack_trace bool?
  max_log_size_mb int?
  rotation_policy string?
  @@dynamic
}
