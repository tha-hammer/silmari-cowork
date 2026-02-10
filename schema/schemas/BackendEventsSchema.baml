// Backend Events Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-11 - Response pattern with rich types
// Fixes: Schema mismatch bug where LLM returned JSON Schema meta-fields

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class BackendEventsResponse {
  events BackendEventDefinition[]
  metadata ResponseMetadata
}

// ==============================================================================
// DOMAIN ENTITY (The "Event" Slice)
// ==============================================================================

class BackendEventDefinition {
  // Core identification
  function_id string @description("Function that triggers or handles this event")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Event specification
  event_id string @description("Unique identifier for the event")
  event_name string @description("Name of the event (e.g., user_login, order_created)")
  description string @description("Clear description of what this event represents")
  
  // Event behavior
  triggers string[] @description("What triggers this event (function names, user actions)")
  handlers string[] @description("Which handlers/subscribers process this event")
  
  // Event data
  payload EventPayload? @description("Event payload structure")
  
  // Event metadata
  event_metadata EventMetadata? @description("Event-specific metadata")
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class EventPayload {
  fields PayloadField[] @description("Fields in the event payload")
  example string? @description("Example payload JSON")
}

class PayloadField {
  name string @description("Field name")
  type string @description("Field type")
  description string @description("Field purpose")
  required bool @description("Whether field is required")
}

class EventMetadata {
  event_type string? @description("Type of event: domain|integration|system")
  priority string? @description("Event priority: high|medium|low")
  is_async bool? @description("Whether event is processed asynchronously")
  retention_days int? @description("How long to retain event data")
}

// Note: ResponseMetadata is imported from FrontendCommonSchema.baml

// ==============================================================================
// BACKWARD COMPATIBILITY - Keep old schema name for function return type
// ==============================================================================

class BackendEventsSchema {
  backend BackendEventsSchemaBackend
}

class BackendEventsSchemaBackend {
  events BackendEventDefinition[] @description("Array of backend event definitions")
}
