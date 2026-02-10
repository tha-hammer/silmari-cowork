// Shared Objects Converters Response Schema
// Migrated: 2025-10-12 - Response pattern with rich types

class SharedObjectsConvertersResponse {
  converters SharedConverterDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedConverterDefinition {
  function_id string
  acceptance_criteria_id string
  converter_name string
  converter_type string @description("Type: TypeConverter|FormatConverter|UnitConverter|EncodingConverter")
  description string
  
  source_type string
  target_type string
  bidirectional bool?
  
  conversion_rules SharedConversionRule[]?
  @@dynamic
}

class SharedConversionRule {
  rule_name string
  rule_logic string
  precision_loss bool?
  @@dynamic
}
