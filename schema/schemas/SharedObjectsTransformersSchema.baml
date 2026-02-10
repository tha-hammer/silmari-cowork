// Shared Objects Transformers Response Schema
// Migrated: 2025-10-12 - Response pattern

class SharedObjectsTransformersResponse {
  transformers SharedTransformerDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedTransformerDefinition {
  function_id string
  acceptance_criteria_id string
  transformer_name string
  transformer_type string @description("Type: DataTransformer|ObjectTransformer|StreamTransformer")
  description string
  input_type string
  output_type string
  bidirectional bool?
  @@dynamic
}
