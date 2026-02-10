// Shared Objects Serializers Response Schema
// Migrated: 2025-10-12 - Response pattern

class SharedObjectsSerializersResponse {
  serializers SharedSerializerDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedSerializerDefinition {
  function_id string
  acceptance_criteria_id string
  serializer_name string
  serializer_type string @description("Type: JSONSerializer|BinarySerializer|XMLSerializer")
  description string
  source_type string
  target_format string
  compression_enabled bool?
  @@dynamic
}
