// Shared Objects Managers Response Schema
// Migrated: 2025-10-12 - Response pattern with rich types

class SharedObjectsManagersResponse {
  managers SharedManagerDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedManagerDefinition {
  function_id string
  acceptance_criteria_id string
  manager_name string
  manager_type string @description("Type: ResourceManager|StateManager|ConnectionManager|LifecycleManager")
  description string
  
  manages_resource string
  operations SharedManagerOperation[]
  
  singleton bool?
  thread_safe bool?
  
  @@dynamic
}

class SharedManagerOperation {
  operation_name string
  operation_type string @description("Type: Acquire|Release|Initialize|Destroy|Monitor")
  description string
  @@dynamic
}
