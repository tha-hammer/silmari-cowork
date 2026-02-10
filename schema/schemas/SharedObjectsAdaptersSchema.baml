// Shared Objects Adapters Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class SharedObjectsAdaptersResponse {
  adapters SharedAdapterDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Shared Adapter" Slice)
// ==============================================================================

class SharedAdapterDefinition {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Adapter specification
  adapter_name string @description("Name of the shared adapter")
  adapter_purpose string @description("Adapter purpose: InterfaceAdapter|DataAdapter|ProtocolAdapter|FormatAdapter")
  description string @description("Adapter purpose and functionality")
  
  // Interface mapping
  source_interface SharedAdapterInterface @description("Source interface specification")
  target_interface SharedAdapterInterface @description("Target interface specification")
  
  // Adapter methods
  methods SharedAdapterMethod[] @description("Adapter methods")
  
  // Transformations
  transformations SharedAdapterTransformation[]? @description("Data transformations applied")
  
  // Usage
  usage_info SharedAdapterUsage @description("Adapter usage information")
  
  @@dynamic
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class SharedAdapterInterface {
  interface_name string @description("Interface name")
  interface_type string @description("Interface type or contract")
  version string? @description("Interface version")
  @@dynamic
}

class SharedAdapterMethod {
  method_name string @description("Adapter method name")
  description string @description("Method description")
  
  // Method mapping
  source_method string @description("Source interface method")
  target_method string @description("Target interface method")
  
  // Method signature
  parameters SharedAdapterParameter[] @description("Method parameters")
  return_type SharedAdapterReturnType @description("Return type")
  
  // Transformation
  transformation_applied string? @description("Transformation applied during adaptation")
  
  @@dynamic
}

class SharedAdapterParameter {
  parameter_name string @description("Parameter name")
  parameter_type string @description("Parameter type")
  source_parameter string? @description("Mapped from source parameter")
  transformation string? @description("Parameter transformation")
  @@dynamic
}

class SharedAdapterReturnType {
  return_type string @description("Return type")
  source_return_type string? @description("Source return type before adaptation")
  transformation string? @description("Return value transformation")
  @@dynamic
}

class SharedAdapterTransformation {
  transformation_name string @description("Transformation name")
  transformation_type string @description("Transformation type: TypeConversion|StructureMapping|ProtocolTranslation|FormatConversion")
  description string @description("Transformation description")
  @@dynamic
}

class SharedAdapterUsage {
  shared_across_domains bool @description("Used across multiple domains")
  domains string[]? @description("Domains using this adapter")
  reusability string @description("Reusability: High|Medium|Low")
  @@dynamic
}

// Note: ResponseMetadata is imported from FrontendCommonSchema.baml
