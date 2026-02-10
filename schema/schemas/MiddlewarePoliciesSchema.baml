// Migrated from /home/maceo/Dev/CodeWriter5/code-writer/src2/schemas/v2/middleware/policies.schema.json
// Original JSON schema title: Middleware Policies Schema
// Migration date: 2025-09-30T20:45:46.071146
// Enhanced date: 2025-10-07 - BAML SAP Integration

// Middleware Policies Response Schema
class MiddlewarePoliciesResponse {
  policies PolicyDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class PolicyDefinition {
  function_id string
  acceptance_criteria_id string
  policy_name string
  type string  // access|security|validation|business_rule
  scope string  // global|service|function|resource
  conditions PolicyCondition[]
  rules PolicyRule[]
  enforcement string  // strict|advisory|logging_only
  bypass_conditions string[]
  priority int
  dependencies string[]
  description string
  path string
  @@dynamic
}

class PolicyCondition {
  condition_type string
  expression string
  parameters map<string, string>
  @@dynamic
}

class PolicyRule {
  rule_name string
  rule_logic string
  action_on_success string
  action_on_failure string
  logging bool
  @@dynamic
}

// Legacy classes kept for backward compatibility
class MiddlewarePoliciesSchemaExecutionpatterns {
  @@dynamic
  function_id string?
  acceptance_criteria_id string?
  conditions string?
  rules string?
  bypass_conditions string?
  description string?
}

class MiddlewarePoliciesSchemaMiddleware {
  @@dynamic
  execution_patterns map<string, string>?
}

class MiddlewarePoliciesSchema {
  @@dynamic
  middleware MiddlewarePoliciesSchemaMiddleware?
}
