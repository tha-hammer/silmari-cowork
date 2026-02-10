// Shared Objects Data Types Response Schema
// Migrated: 2025-10-12 - Response pattern with rich types

class SharedObjectsDataTypesResponse {
  data_types SharedDataTypeDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedDataTypeDefinition {
  function_id string
  acceptance_criteria_id string
  type_name string
  type_category string @description("Category: Primitive|Composite|Collection|CustomType")
  description string
  
  base_type string?
  fields SharedDataTypeField[]?
  constraints SharedDataTypeConstraint[]?
  
  @@dynamic
}

class SharedDataTypeField {
  field_name string
  field_type string
  required bool
  default_value string?
  @@dynamic
}

class SharedDataTypeConstraint {
  constraint_type string
  constraint_value string
  @@dynamic
}
