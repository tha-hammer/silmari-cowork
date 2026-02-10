// Shared Objects Parsers Response Schema
// Migrated: 2025-10-12 - Response pattern

class SharedObjectsParsersResponse {
  parsers SharedParserDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedParserDefinition {
  function_id string
  acceptance_criteria_id string
  parser_name string
  parser_type string @description("Type: JSONParser|XMLParser|CSVParser|CustomParser")
  description string
  source_format string
  target_format string
  strict_mode bool?
  @@dynamic
}
