// Shared Objects Helpers Response Schema
// Migrated: 2025-10-12 - Response pattern with rich types

class SharedObjectsHelpersResponse {
  helpers SharedHelperDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedHelperDefinition {
  function_id string
  acceptance_criteria_id string
  helper_name string
  helper_category string @description("Category: StringHelper|ArrayHelper|ObjectHelper|MathHelper|DateHelper")
  description string
  
  functions SharedHelperFunction[]
  stateless bool?
  
  @@dynamic
}

class SharedHelperFunction {
  function_name string
  description string
  parameters SharedHelperParameter[]
  return_type string
  pure_function bool?
  @@dynamic
}

class SharedHelperParameter {
  parameter_name string
  parameter_type string
  required bool
  @@dynamic
}
