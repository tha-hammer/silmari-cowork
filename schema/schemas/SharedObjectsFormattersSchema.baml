// Shared Objects Formatters Response Schema
// Migrated: 2025-10-12 - Response pattern with rich types

class SharedObjectsFormattersResponse {
  formatters SharedFormatterDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedFormatterDefinition {
  function_id string
  acceptance_criteria_id string
  formatter_name string
  formatter_type string @description("Type: DateFormatter|NumberFormatter|StringFormatter|CustomFormatter")
  description string
  
  input_format string
  output_format string
  locale_support bool?
  
  formatting_rules SharedFormattingRule[]?
  @@dynamic
}

class SharedFormattingRule {
  rule_name string
  rule_pattern string
  example_input string?
  example_output string?
  @@dynamic
}
