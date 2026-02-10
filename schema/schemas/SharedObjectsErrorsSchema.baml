// Shared Objects Errors Response Schema
// Migrated: 2025-10-12 - Response pattern with rich types

class SharedObjectsErrorsResponse {
  error_types SharedErrorTypeDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedErrorTypeDefinition {
  function_id string
  acceptance_criteria_id string
  error_name string
  error_category string @description("Category: ValidationError|BusinessError|SystemError|SecurityError")
  description string
  
  error_code string
  http_status_code int?
  severity string @description("Severity: Critical|High|Medium|Low")
  
  recovery_strategy string?
  user_message string?
  
  @@dynamic
}
