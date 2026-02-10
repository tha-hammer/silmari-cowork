// Shared Objects Structures Response Schema
// Migrated: 2025-10-12 - Response pattern

class SharedObjectsStructuresResponse {
  structures SharedStructureDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedStructureDefinition {
  function_id string
  acceptance_criteria_id string
  structure_name string
  structure_type string @description("Type: List|Set|Map|Tree|Graph|Queue|Stack")
  description string
  generic_type string?
  thread_safe bool?
  @@dynamic
}
