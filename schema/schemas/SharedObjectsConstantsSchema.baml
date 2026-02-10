// Shared Objects Constants Response Schema
// Migrated: 2025-10-12 - Response pattern with rich types

class SharedObjectsConstantsResponse {
  constants SharedConstantDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedConstantDefinition {
  function_id string
  acceptance_criteria_id string
  constant_name string
  constant_type string @description("Type: Config|Environment|BusinessRule|SystemLimit")
  value_type string @description("Value type: string|number|boolean|object|array")
  value string
  description string
  
  scope string? @description("Scope: Global|Domain|Feature")
  immutable bool? 
  @@dynamic
}
