// Shared Objects Generators Response Schema
// Migrated: 2025-10-12 - Response pattern with rich types

class SharedObjectsGeneratorsResponse {
  generators SharedGeneratorDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedGeneratorDefinition {
  function_id string
  acceptance_criteria_id string
  generator_name string
  generator_type string @description("Type: UUIDGenerator|TokenGenerator|CodeGenerator|DataGenerator")
  description string
  
  output_type string
  deterministic bool?
  
  configuration SharedGeneratorConfig?
  @@dynamic
}

class SharedGeneratorConfig {
  algorithm string?
  seed string?
  length int?
  charset string?
  @@dynamic
}
