// Backend DAOs Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class BackendDAOsResponse {
  daos DAODefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "DAO" Slice)
// ==============================================================================

class DAODefinition {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // DAO specification
  dao_name string @description("Name of the Data Access Object")
  entity_name string @description("Entity/model this DAO manages")
  description string @description("DAO purpose and responsibilities")
  
  // Database configuration
  database_config DAODatabaseConfig @description("Database configuration")
  table_name string? @description("Primary database table name")
  
  // DAO operations
  operations DAOOperation[] @description("CRUD and custom operations")
  
  // Dependencies and relationships
  dependencies DAODependency[] @description("DAO dependencies")
  relationships DAORelationship[]? @description("Entity relationships managed by DAO")
  
  // Performance and optimization
  caching DAOCachingConfig? @description("Caching configuration")
  connection_pooling DAOConnectionPoolConfig? @description("Connection pooling config")
  
  // Transaction support
  transaction_support DAOTransactionSupport @description("Transaction support configuration")
  
  @@dynamic
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class DAODatabaseConfig {
  database_type string @description("Database type: PostgreSQL|MySQL|MongoDB|Redis|SQLite|Oracle|MSSQL")
  connection_string_ref string? @description("Connection string reference/name")
  schema_name string? @description("Database schema name")
  read_only bool? @description("DAO is read-only")
  @@dynamic
}

class DAOOperation {
  operation_name string @description("Operation name (e.g., findById, create, update)")
  operation_type string @description("Operation type: Create|Read|Update|Delete|Custom|Bulk")
  description string @description("Operation purpose and behavior")
  
  // Operation specification
  parameters DAOOperationParameter[] @description("Operation parameters")
  return_type DAOReturnType @description("Return type specification")
  
  // Query details
  query_type string? @description("Query type: SQL|ORM|Native|StoredProcedure")
  query_template string? @description("Query template or ORM method")
  
  // Operation characteristics
  is_async bool @description("Whether operation is asynchronous")
  is_transactional bool? @description("Requires transaction")
  is_bulk bool? @description("Bulk operation")
  
  // Performance
  pagination_support bool? @description("Supports pagination")
  sorting_support bool? @description("Supports sorting")
  filtering_support bool? @description("Supports filtering")
  
  @@dynamic
}

class DAOOperationParameter {
  parameter_name string @description("Parameter name")
  parameter_type string @description("Parameter type")
  required bool @description("Whether parameter is required")
  description string @description("Parameter description")
  default_value string? @description("Default value")
  validation_rules string[]? @description("Validation rules")
  @@dynamic
}

class DAOReturnType {
  type string @description("Return type: Entity|EntityArray|Scalar|Void|Custom")
  entity_type string? @description("Entity class name if applicable")
  nullable bool @description("Result can be null")
  is_array bool @description("Result is array")
  @@dynamic
}

class DAODependency {
  type string @description("Dependency type: Database|Connection|EntityManager|Cache|Logger")
  name string @description("Dependency name")
  required bool @description("Whether dependency is required")
  injection_method string? @description("Injection method: Constructor|Property|Method")
  @@dynamic
}

class DAORelationship {
  relationship_type string @description("Relationship type: OneToOne|OneToMany|ManyToOne|ManyToMany")
  target_entity string @description("Target entity name")
  foreign_key string? @description("Foreign key column")
  cascade_operations string[]? @description("Cascade operations: Delete|Update|All")
  lazy_loading bool? @description("Uses lazy loading")
  @@dynamic
}

class DAOCachingConfig {
  enabled bool @description("Caching enabled")
  cache_type string? @description("Cache type: Memory|Redis|Distributed")
  ttl_seconds int? @description("Cache TTL in seconds")
  cache_key_strategy string? @description("Cache key generation strategy")
  invalidation_strategy string? @description("Cache invalidation strategy")
  cache_operations string[]? @description("Operations to cache: Read|ReadAll|Custom")
  @@dynamic
}

class DAOConnectionPoolConfig {
  enabled bool @description("Connection pooling enabled")
  min_connections int? @description("Minimum pool connections")
  max_connections int? @description("Maximum pool connections")
  connection_timeout_seconds int? @description("Connection timeout")
  idle_timeout_seconds int? @description("Idle connection timeout")
  @@dynamic
}

class DAOTransactionSupport {
  supports_transactions bool @description("Supports transactions")
  isolation_level string? @description("Transaction isolation: ReadUncommitted|ReadCommitted|RepeatableRead|Serializable")
  default_timeout_seconds int? @description("Default transaction timeout")
  rollback_on_error bool? @description("Auto-rollback on error")
  nested_transactions_support bool? @description("Supports nested transactions")
  @@dynamic
}

// Note: ResponseMetadata is imported from FrontendCommonSchema.baml
