/**
 * JSON Schema type definitions for conversion to Zod
 */

/**
 * JSON Schema primitive types
 */
export type JSONSchemaType =
  | 'string'
  | 'number'
  | 'integer'
  | 'boolean'
  | 'array'
  | 'object'
  | 'null'

/**
 * String format hints (commonly used)
 */
export type JSONSchemaStringFormat =
  | 'date-time'
  | 'date'
  | 'time'
  | 'email'
  | 'uri'
  | 'uuid'
  | 'hostname'
  | 'ipv4'
  | 'ipv6'
  | string

/**
 * JSON Schema definition
 */
export interface JSONSchema {
  // Type information
  type?: JSONSchemaType | JSONSchemaType[]
  
  // Metadata
  title?: string
  description?: string
  default?: unknown
  examples?: unknown[]
  
  // String constraints
  minLength?: number
  maxLength?: number
  pattern?: string
  format?: JSONSchemaStringFormat
  
  // Number constraints
  minimum?: number
  maximum?: number
  exclusiveMinimum?: number
  exclusiveMaximum?: number
  multipleOf?: number
  
  // Array constraints
  items?: JSONSchema | JSONSchema[]
  minItems?: number
  maxItems?: number
  uniqueItems?: boolean
  
  // Object constraints
  properties?: Record<string, JSONSchema>
  required?: string[]
  additionalProperties?: boolean | JSONSchema
  minProperties?: number
  maxProperties?: number
  
  // Enum
  enum?: unknown[]
  const?: unknown
  
  // Combinators
  oneOf?: JSONSchema[]
  anyOf?: JSONSchema[]
  allOf?: JSONSchema[]
  not?: JSONSchema
  
  // Conditionals
  if?: JSONSchema
  then?: JSONSchema
  else?: JSONSchema
  
  // References (basic support)
  $ref?: string
  $defs?: Record<string, JSONSchema>
  definitions?: Record<string, JSONSchema>
  
  // Nullable shorthand
  nullable?: boolean
}

/**
 * Options for JSON Schema to Zod conversion
 */
export interface ConvertOptions {
  /**
   * Whether to make all properties optional by default
   * @default false
   */
  allOptional?: boolean
  
  /**
   * Whether to allow unknown keys on objects (passthrough)
   * @default false
   */
  passthrough?: boolean
  
  /**
   * Custom definitions for $ref resolution
   */
  definitions?: Record<string, JSONSchema>
}

