// Shared Objects Schema (Container)
// Migrated: 2025-10-12 - Response pattern

class SharedObjectsResponse {
  components SharedObjectComponentSummary[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedObjectComponentSummary {
  function_id string
  acceptance_criteria_id string
  component_name string
  component_type string @description("Type: Adapter|Builder|Cacher|Converter|Parser|Validator|etc")
  description string
  reusability string @description("Reusability: High|Medium|Low")
  domains_using string[]?
  @@dynamic
}
