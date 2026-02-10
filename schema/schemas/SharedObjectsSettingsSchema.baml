// Shared Objects Settings Response Schema
// Migrated: 2025-10-12 - Response pattern

class SharedObjectsSettingsResponse {
  settings SharedSettingDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedSettingDefinition {
  function_id string
  acceptance_criteria_id string
  setting_name string
  setting_category string @description("Category: Application|System|User|Feature")
  description string
  value_type string
  default_value string?
  validation_rules string[]?
  @@dynamic
}
