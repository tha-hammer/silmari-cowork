// Shared Objects Verifiers Response Schema
// Migrated: 2025-10-12 - Response pattern

class SharedObjectsVerifiersResponse {
  verifiers SharedVerifierDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

class SharedVerifierDefinition {
  function_id string
  acceptance_criteria_id string
  verifier_name string
  verifier_type string @description("Type: DataVerifier|IntegrityVerifier|AuthenticityVerifier")
  description string
  verification_method string
  verification_criteria string[]?
  @@dynamic
}
