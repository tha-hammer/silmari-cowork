// Backend Auth Response Schema
// Following canonical Response pattern
// Migrated: 2025-10-12 - Response pattern with rich types

// ==============================================================================
// TOP-LEVEL RESPONSE
// ==============================================================================

class BackendAuthResponse {
  auth_components AuthComponentDefinition[]
  metadata ResponseMetadata
  @@dynamic
}

// ==============================================================================
// DOMAIN ENTITY (The "Auth Component" Slice)
// ==============================================================================

class AuthComponentDefinition {
  // Core identification
  function_id string @description("Unique function identifier")
  acceptance_criteria_id string @description("Acceptance criteria reference")
  
  // Auth component specification
  component_name string @description("Name of the auth component")
  component_type string @description("Component type: Authentication|Authorization|SessionManagement|TokenManagement|PasswordManagement")
  description string @description("Component purpose and functionality")
  
  // Authentication strategy
  auth_strategy AuthStrategy? @description("Authentication strategy if applicable")
  
  // Authorization configuration
  authz_config BackendAuthorizationConfig? @description("Authorization configuration if applicable")
  
  // Token management
  token_config TokenConfig? @description("Token configuration")
  
  // Session management
  session_config SessionConfig? @description("Session configuration")
  
  // Security policies
  security_policies SecurityPolicy[] @description("Security policies")
  
  // Dependencies
  dependencies AuthComponentDependency[] @description("Component dependencies")
  
  @@dynamic
}

// ==============================================================================
// NESTED SUPPORTING CLASSES
// ==============================================================================

class AuthStrategy {
  strategy_type string @description("Strategy type: JWT|OAuth2|SAML|Basic|ApiKey|Certificate|Biometric|MFA")
  provider string? @description("Auth provider: Internal|Google|Auth0|Okta|Azure|Custom")
  
  // Strategy configuration
  credentials_location string @description("Credentials location: Header|Cookie|Query|Body")
  token_format string? @description("Token format: JWT|Opaque|Custom")
  
  // Validation
  validation_rules AuthValidationRule[] @description("Validation rules")
  
  // MFA configuration
  mfa_enabled bool? @description("Multi-factor authentication enabled")
  mfa_methods string[]? @description("MFA methods: SMS|Email|TOTP|Biometric")
  
  @@dynamic
}

class AuthValidationRule {
  rule_type string @description("Rule type: TokenExpiry|Signature|Issuer|Audience|Claims|Custom")
  rule_config map<string, string>? @description("Rule configuration")
  required bool @description("Rule must pass")
  @@dynamic
}

class BackendAuthorizationConfig {
  authz_model string @description("Authorization model: RBAC|ABAC|PBAC|ACL|Custom")
  
  // Role-based access control
  roles AuthRole[]? @description("Roles configuration")
  
  // Permission-based access control  
  permissions AuthPermission[]? @description("Permissions configuration")
  
  // Policies
  policies AuthPolicy[]? @description("Authorization policies")
  
  // Behavior
  default_deny bool @description("Default deny if no rule matches")
  hierarchical bool? @description("Supports hierarchical permissions")
  
  @@dynamic
}

class AuthRole {
  role_name string @description("Role name")
  description string @description("Role description")
  permissions string[] @description("Permissions granted by this role")
  inherits_from string[]? @description("Parent roles")
  @@dynamic
}

class AuthPermission {
  permission_name string @description("Permission name")
  description string @description("Permission description")
  resource string @description("Resource this permission applies to")
  actions string[] @description("Actions allowed: Read|Write|Delete|Execute")
  @@dynamic
}

class AuthPolicy {
  policy_name string @description("Policy name")
  description string @description("Policy description")
  effect string @description("Policy effect: Allow|Deny")
  conditions AuthPolicyCondition[] @description("Conditions for policy to apply")
  @@dynamic
}

class AuthPolicyCondition {
  condition_type string @description("Condition type: Time|IPAddress|UserAttribute|ResourceAttribute|Custom")
  operator string @description("Operator: Equals|NotEquals|In|NotIn|GreaterThan|LessThan")
  value string @description("Condition value")
  @@dynamic
}

class TokenConfig {
  token_type string @description("Token type: JWT|RefreshToken|AccessToken|IdToken")
  
  // Token generation
  issuer string? @description("Token issuer")
  expiry_seconds int @description("Token expiry in seconds")
  refresh_enabled bool? @description("Refresh token enabled")
  refresh_expiry_seconds int? @description("Refresh token expiry in seconds")
  
  // Token signing
  signing_algorithm string @description("Signing algorithm: HS256|HS512|RS256|RS512|ES256")
  secret_key_ref string? @description("Secret key reference")
  
  // Token claims
  standard_claims string[]? @description("Standard JWT claims included")
  custom_claims string[]? @description("Custom claims included")
  
  @@dynamic
}

class SessionConfig {
  storage_type string @description("Session storage: Memory|Redis|Database|Cookie")
  
  // Session behavior
  expiry_seconds int @description("Session expiry in seconds")
  sliding_expiration bool? @description("Sliding expiration enabled")
  absolute_expiration bool? @description("Absolute expiration enabled")
  
  // Session security
  secure_only bool @description("HTTPS only")
  http_only bool @description("HTTP only (no JavaScript access)")
  same_site string? @description("SameSite policy: Strict|Lax|None")
  
  // Session validation
  validate_ip bool? @description("Validate IP address")
  validate_user_agent bool? @description("Validate user agent")
  
  @@dynamic
}

class SecurityPolicy {
  policy_name string @description("Security policy name")
  policy_type string @description("Policy type: PasswordPolicy|LockoutPolicy|RateLimitPolicy|AuditPolicy")
  description string @description("Policy description")
  
  // Policy configuration
  enabled bool @description("Policy is enabled")
  settings map<string, string> @description("Policy settings")
  
  @@dynamic
}

class AuthComponentDependency {
  type string @description("Dependency type: UserRepository|TokenStore|SessionStore|CryptoService|AuditService")
  name string @description("Dependency name")
  required bool @description("Whether dependency is required")
  injection_method string? @description("Injection method: Constructor|Property|Method")
  @@dynamic
}

// Note: ResponseMetadata is imported from FrontendCommonSchema.baml
