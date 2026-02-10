// Shared Objects Utilities Response Schema
// Migrated: 2025-10-12 - Response pattern

class SharedObjectsUtilitiesResponse {
  utilities SharedUtilityDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedUtilityDefinition {
  function_id string
  acceptance_criteria_id string
  utility_name string
  utility_category string @description("Category: StringUtil|ArrayUtil|ObjectUtil|DateUtil|MathUtil")
  description string
  functions SharedUtilityFunction[]
  stateless bool?
  @@dynamic
}

class SharedUtilityFunction {
  function_name string
  description string
  parameters string[]
  return_type string
  @@dynamic
}
