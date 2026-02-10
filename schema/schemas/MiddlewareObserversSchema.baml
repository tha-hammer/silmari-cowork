// Migrated from /home/maceo/Dev/CodeWriter5/code-writer/src2/schemas/v2/middleware/observers.schema.json
// Original JSON schema title: Middleware Observers Schema
// Migration date: 2025-09-30T20:45:46.070946
// Enhanced date: 2025-10-07 - BAML SAP Integration

// Middleware Observers Response Schema
class MiddlewareObserversResponse {
  observers ObserverDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class ObserverDefinition {
  function_id string
  acceptance_criteria_id string
  observer_name string
  type string  // event|state|lifecycle|metric
  events_watched string[]
  trigger_conditions TriggerCondition
  actions ObserverAction[]
  priority int
  async_execution bool
  dependencies string[]
  description string
  path string
  @@dynamic
}

class TriggerCondition {
  event_pattern string
  condition_logic string
  parameters map<string, string>
  @@dynamic
}

class ObserverAction {
  action_type string  // log|notify|transform|aggregate|alert
  implementation string
  parameters map<string, string>
  side_effects string[]
  @@dynamic
}

// Legacy classes kept for backward compatibility
class MiddlewareObserversSchemaInterceptors {
  @@dynamic
  function_id string?
  acceptance_criteria_id string?
  type string?
  base_interface string?
  exports string[]?
  imports map<string, string>?
  dependencies string[]?
  description string?
  path string?
  function_definition string?
  execution_stage string?
  priority string?
  conditions string?
  actions string?
}

class MiddlewareObserversSchemaMiddleware {
  @@dynamic
  interceptors map<string, string>?
}

class MiddlewareObserversSchema {
  @@dynamic
  middleware MiddlewareObserversSchemaMiddleware?
}
