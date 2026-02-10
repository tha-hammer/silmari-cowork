// Shared Objects Factories Response Schema
// Migrated: 2025-10-12 - Response pattern with rich types

class SharedObjectsFactoriesResponse {
  factories SharedFactoryDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedFactoryDefinition {
  function_id string
  acceptance_criteria_id string
  factory_name string
  factory_type string @description("Type: AbstractFactory|FactoryMethod|StaticFactory|DependencyInjection")
  description string
  
  creates_type string
  creation_methods SharedFactoryMethod[]
  
  singleton bool?
  lazy_initialization bool?
  
  @@dynamic
}

class SharedFactoryMethod {
  method_name string
  parameters SharedFactoryParameter[]
  returns string
  description string
  @@dynamic
}

class SharedFactoryParameter {
  parameter_name string
  parameter_type string
  required bool
  @@dynamic
}
