// Shared Objects Caching Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

class SharedObjectsCachingResponse {
  caching_strategies SharedCachingStrategyDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedCachingStrategyDefinition {
  function_id string
  acceptance_criteria_id string
  strategy_name string
  strategy_type string @description("Strategy: LRU|LFU|FIFO|TTL|WriteThrough|WriteBack")
  description string
  
  configuration SharedCachingConfig
  invalidation SharedCachingInvalidation?
  performance SharedCachingPerformance?
  
  @@dynamic
}

class SharedCachingConfig {
  storage_type string @description("Storage: Memory|Redis|Memcached|LocalStorage|IndexedDB")
  max_size_mb int?
  ttl_seconds int?
  eviction_policy string?
  @@dynamic
}

class SharedCachingInvalidation {
  auto_invalidate bool
  invalidation_triggers string[]?
  invalidation_strategy string?
  @@dynamic
}

class SharedCachingPerformance {
  hit_rate_target float?
  max_latency_ms int?
  compression_enabled bool?
  @@dynamic
}

// Note: ResponseMetadata is imported from FrontendCommonSchema.baml
