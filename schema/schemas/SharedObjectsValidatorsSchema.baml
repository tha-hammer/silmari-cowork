// Shared Objects Validators Response Schema
// Migrated: 2025-10-12 - Response pattern

class SharedObjectsValidatorsResponse {
  validators SharedValidatorDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedValidatorDefinition {
  function_id string
  acceptance_criteria_id string
  validator_name string
  validator_type string @description("Type: SchemaValidator|BusinessRuleValidator|DataValidator")
  description string
  validation_rules SharedValidationRule[]
  @@dynamic
}

class SharedValidationRule {
  rule_name string
  rule_type string
  constraint string
  error_message string
  @@dynamic
}
