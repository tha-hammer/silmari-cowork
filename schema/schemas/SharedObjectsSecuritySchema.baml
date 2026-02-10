// Shared Objects Security Response Schema
// Migrated: 2025-10-12 - Response pattern

class SharedObjectsSecurityResponse {
  security_components SharedSecurityComponentDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedSecurityComponentDefinition {
  function_id string
  acceptance_criteria_id string
  component_name string
  component_type string @description("Type: Encryption|Hashing|TokenGeneration|AccessControl")
  description string
  algorithm string?
  key_size int?
  @@dynamic
}
