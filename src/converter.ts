/**
 * JSONSchemaToZod - Convert JSON Schema to Zod schemas at runtime
 * 
 * Supports Zod v3 and v4. Uses the project's Zod instance to avoid
 * version conflicts that occur with bundled dependencies.
 */
import { z, type ZodTypeAny } from 'zod'
import type { JSONSchema, ConvertOptions } from './types'

/**
 * Converts JSON Schema to Zod schemas at runtime.
 * 
 * @example
 * ```typescript
 * import { JSONSchemaToZod } from 'zodify'
 * 
 * const jsonSchema = {
 *   type: 'object',
 *   properties: {
 *     name: { type: 'string' },
 *     age: { type: 'number', minimum: 0 },
 *   },
 *   required: ['name', 'age'],
 * }
 * 
 * const zodSchema = JSONSchemaToZod.convert(jsonSchema)
 * const result = zodSchema.parse({ name: 'John', age: 30 })
 * ```
 */
export class JSONSchemaToZod {
  /**
   * Convert a JSON Schema to a Zod schema
   */
  static convert(schema: JSONSchema, options: ConvertOptions = {}): ZodTypeAny {
    const definitions = {
      ...schema.$defs,
      ...schema.definitions,
      ...options.definitions,
    }
    
    return this.convertSchema(schema, { ...options, definitions })
  }

  /**
   * Internal conversion method
   */
  private static convertSchema(
    schema: JSONSchema,
    options: ConvertOptions & { definitions?: Record<string, JSONSchema> },
  ): ZodTypeAny {
    // Handle $ref
    if (schema.$ref) {
      return this.resolveRef(schema.$ref, options)
    }

    // Handle combinators first
    if (schema.oneOf) {
      return this.convertOneOf(schema.oneOf, options)
    }
    if (schema.anyOf) {
      return this.convertAnyOf(schema.anyOf, options)
    }
    if (schema.allOf) {
      return this.convertAllOf(schema.allOf, options)
    }

    // Handle const
    if (schema.const !== undefined) {
      return z.literal(schema.const as string | number | boolean)
    }

    // Handle enum
    if (schema.enum) {
      return this.convertEnum(schema.enum)
    }

    // Handle nullable
    const baseSchema = this.convertByType(schema, options)
    
    if (schema.nullable) {
      return baseSchema.nullable()
    }

    return this.applyMetadata(baseSchema, schema)
  }

  /**
   * Convert schema based on type
   */
  private static convertByType(
    schema: JSONSchema,
    options: ConvertOptions & { definitions?: Record<string, JSONSchema> },
  ): ZodTypeAny {
    const type = schema.type

    // Handle array of types (e.g., ["string", "null"])
    if (Array.isArray(type)) {
      const types = type.filter((t) => t !== 'null')
      const hasNull = type.includes('null')
      
      if (types.length === 1) {
        const baseSchema = this.convertByType({ ...schema, type: types[0] }, options)
        return hasNull ? baseSchema.nullable() : baseSchema
      }
      
      // Multiple types - create union
      const schemas = types.map((t) =>
        this.convertByType({ ...schema, type: t }, options),
      )
      if (schemas.length >= 2) {
        const union = z.union([schemas[0], schemas[1], ...schemas.slice(2)])
        return hasNull ? union.nullable() : union
      }
      if (schemas.length === 1) {
        return hasNull ? schemas[0].nullable() : schemas[0]
      }
      return hasNull ? z.null() : z.unknown()
    }

    switch (type) {
      case 'string':
        return this.convertString(schema)
      case 'number':
      case 'integer':
        return this.convertNumber(schema, type === 'integer')
      case 'boolean':
        return z.boolean()
      case 'array':
        return this.convertArray(schema, options)
      case 'object':
        return this.convertObject(schema, options)
      case 'null':
        return z.null()
      default:
        // No type specified - could be anything
        // Check if it has object-like properties
        if (schema.properties) {
          return this.convertObject(schema, options)
        }
        // Default to unknown
        return z.unknown()
    }
  }

  /**
   * Convert string schema
   */
  private static convertString(schema: JSONSchema): ZodTypeAny {
    let zodSchema: ZodTypeAny = z.string()

    // Apply string-specific validations
    if (schema.minLength !== undefined) {
      zodSchema = (zodSchema as z.ZodString).min(schema.minLength)
    }
    if (schema.maxLength !== undefined) {
      zodSchema = (zodSchema as z.ZodString).max(schema.maxLength)
    }
    if (schema.pattern) {
      zodSchema = (zodSchema as z.ZodString).regex(new RegExp(schema.pattern))
    }

    // Apply format validations
    if (schema.format) {
      switch (schema.format) {
        case 'email':
          zodSchema = (zodSchema as z.ZodString).email()
          break
        case 'uri':
          zodSchema = (zodSchema as z.ZodString).url()
          break
        case 'uuid':
          zodSchema = (zodSchema as z.ZodString).uuid()
          break
        case 'date-time':
          zodSchema = (zodSchema as z.ZodString).datetime()
          break
        case 'date':
          zodSchema = (zodSchema as z.ZodString).date()
          break
        case 'time':
          zodSchema = (zodSchema as z.ZodString).time()
          break
        case 'ipv4':
          // IPv4 pattern validation
          zodSchema = (zodSchema as z.ZodString).regex(
            /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
            'Invalid IPv4 address',
          )
          break
        case 'ipv6':
          // IPv6 pattern validation (simplified)
          zodSchema = (zodSchema as z.ZodString).regex(
            /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::$|^([0-9a-fA-F]{1,4}:){1,7}:$|^([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}$|^([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}$|^([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}$|^([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}$|^([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}$|^[0-9a-fA-F]{1,4}:(:[0-9a-fA-F]{1,4}){1,6}$|^:(:[0-9a-fA-F]{1,4}){1,7}$|^::(ffff(:0{1,4})?:)?((25[0-5]|(2[0-4]|1?[0-9])?[0-9])\.){3}(25[0-5]|(2[0-4]|1?[0-9])?[0-9])$/i,
            'Invalid IPv6 address',
          )
          break
        // Other formats are informational only
      }
    }

    return zodSchema
  }

  /**
   * Convert number/integer schema
   */
  private static convertNumber(schema: JSONSchema, isInteger: boolean): ZodTypeAny {
    let zodSchema: ZodTypeAny = z.number()

    if (isInteger) {
      zodSchema = (zodSchema as z.ZodNumber).int()
    }

    if (schema.minimum !== undefined) {
      zodSchema = (zodSchema as z.ZodNumber).min(schema.minimum)
    }
    if (schema.maximum !== undefined) {
      zodSchema = (zodSchema as z.ZodNumber).max(schema.maximum)
    }
    if (schema.exclusiveMinimum !== undefined) {
      zodSchema = (zodSchema as z.ZodNumber).gt(schema.exclusiveMinimum)
    }
    if (schema.exclusiveMaximum !== undefined) {
      zodSchema = (zodSchema as z.ZodNumber).lt(schema.exclusiveMaximum)
    }
    if (schema.multipleOf !== undefined) {
      zodSchema = (zodSchema as z.ZodNumber).multipleOf(schema.multipleOf)
    }

    return zodSchema
  }

  /**
   * Convert array schema
   */
  private static convertArray(
    schema: JSONSchema,
    options: ConvertOptions & { definitions?: Record<string, JSONSchema> },
  ): ZodTypeAny {
    let itemSchema: ZodTypeAny = z.unknown()

    if (schema.items) {
      if (Array.isArray(schema.items)) {
        // Tuple - array of different types at each position
        if (schema.items.length >= 1) {
          const tupleSchemas = schema.items.map((item) =>
            this.convertSchema(item, options),
          )
          return z.tuple([tupleSchemas[0], ...tupleSchemas.slice(1)])
        }
        return z.tuple([])
      } else {
        itemSchema = this.convertSchema(schema.items, options)
      }
    }

    let zodSchema: ZodTypeAny = z.array(itemSchema)

    if (schema.minItems !== undefined) {
      zodSchema = (zodSchema as z.ZodArray<ZodTypeAny>).min(schema.minItems)
    }
    if (schema.maxItems !== undefined) {
      zodSchema = (zodSchema as z.ZodArray<ZodTypeAny>).max(schema.maxItems)
    }

    return zodSchema
  }

  /**
   * Convert object schema
   */
  private static convertObject(
    schema: JSONSchema,
    options: ConvertOptions & { definitions?: Record<string, JSONSchema> },
  ): ZodTypeAny {
    const properties = schema.properties || {}
    const required = new Set(schema.required || [])
    
    const shape: Record<string, ZodTypeAny> = {}

    for (const [key, propSchema] of Object.entries(properties)) {
      let propZod = this.convertSchema(propSchema, options)
      
      // Make optional if not in required array (or if allOptional is true)
      if (options.allOptional || !required.has(key)) {
        propZod = propZod.optional()
      }
      
      shape[key] = propZod
    }

    let zodSchema: ZodTypeAny = z.object(shape)

    // Handle additionalProperties
    if (schema.additionalProperties === true || options.passthrough) {
      zodSchema = (zodSchema as z.ZodObject<Record<string, ZodTypeAny>>).passthrough()
    } else if (schema.additionalProperties === false) {
      zodSchema = (zodSchema as z.ZodObject<Record<string, ZodTypeAny>>).strict()
    } else if (typeof schema.additionalProperties === 'object') {
      // additionalProperties is a schema - use catchall
      const additionalSchema = this.convertSchema(schema.additionalProperties, options)
      zodSchema = (zodSchema as z.ZodObject<Record<string, ZodTypeAny>>).catchall(additionalSchema)
    }

    return zodSchema
  }

  /**
   * Convert enum schema
   */
  private static convertEnum(enumValues: unknown[]): ZodTypeAny {
    // Filter to only primitive values
    const primitives = enumValues.filter(
      (v): v is string | number | boolean =>
        typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean',
    )

    if (primitives.length === 0) {
      return z.unknown()
    }

    // Single value - use literal
    if (primitives.length === 1) {
      return z.literal(primitives[0])
    }

    // All strings - use z.enum
    if (primitives.every((v): v is string => typeof v === 'string')) {
      return z.enum(primitives as [string, ...string[]])
    }

    // Mixed types - use union of literals (need at least 2 for union)
    const literals = primitives.map((v) => z.literal(v))
    if (literals.length >= 2) {
      return z.union([literals[0], literals[1], ...literals.slice(2)])
    }
    return literals[0]
  }

  /**
   * Convert oneOf combinator
   */
  private static convertOneOf(
    schemas: JSONSchema[],
    options: ConvertOptions & { definitions?: Record<string, JSONSchema> },
  ): ZodTypeAny {
    const zodSchemas = schemas.map((s) => this.convertSchema(s, options))
    
    if (zodSchemas.length === 0) {
      return z.unknown()
    }
    if (zodSchemas.length === 1) {
      return zodSchemas[0]
    }
    
    return z.union([zodSchemas[0], zodSchemas[1], ...zodSchemas.slice(2)])
  }

  /**
   * Convert anyOf combinator (treated same as oneOf for validation)
   */
  private static convertAnyOf(
    schemas: JSONSchema[],
    options: ConvertOptions & { definitions?: Record<string, JSONSchema> },
  ): ZodTypeAny {
    return this.convertOneOf(schemas, options)
  }

  /**
   * Convert allOf combinator (intersection)
   */
  private static convertAllOf(
    schemas: JSONSchema[],
    options: ConvertOptions & { definitions?: Record<string, JSONSchema> },
  ): ZodTypeAny {
    const zodSchemas = schemas.map((s) => this.convertSchema(s, options))
    
    if (zodSchemas.length === 0) {
      return z.unknown()
    }
    if (zodSchemas.length === 1) {
      return zodSchemas[0]
    }

    // Create intersection
    let result = zodSchemas[0]
    for (let i = 1; i < zodSchemas.length; i++) {
      result = z.intersection(result, zodSchemas[i])
    }
    return result
  }

  /**
   * Resolve $ref to a schema
   */
  private static resolveRef(
    ref: string,
    options: ConvertOptions & { definitions?: Record<string, JSONSchema> },
  ): ZodTypeAny {
    // Handle local refs like "#/$defs/MyType" or "#/definitions/MyType"
    const match = ref.match(/^#\/(\$defs|definitions)\/(.+)$/)
    
    if (match && options.definitions) {
      const defName = match[2]
      const defSchema = options.definitions[defName]
      
      if (defSchema) {
        return this.convertSchema(defSchema, options)
      }
    }

    // Unresolvable ref - return unknown
    console.warn(`Unable to resolve $ref: ${ref}`)
    return z.unknown()
  }

  /**
   * Apply metadata (description, default) to schema
   */
  private static applyMetadata(schema: ZodTypeAny, jsonSchema: JSONSchema): ZodTypeAny {
    let result = schema

    if (jsonSchema.description) {
      result = result.describe(jsonSchema.description)
    }

    if (jsonSchema.default !== undefined) {
      result = result.default(jsonSchema.default)
    }

    return result
  }
}

/**
 * Convenience function for converting JSON Schema to Zod
 * 
 * @example
 * ```typescript
 * import { jsonSchemaToZod } from 'zodify'
 * 
 * const schema = jsonSchemaToZod({
 *   type: 'object',
 *   properties: {
 *     email: { type: 'string', format: 'email' },
 *   },
 *   required: ['email'],
 * })
 * 
 * schema.parse({ email: 'user@example.com' })
 * ```
 */
export function jsonSchemaToZod(
  schema: JSONSchema,
  options: ConvertOptions = {},
): ZodTypeAny {
  return JSONSchemaToZod.convert(schema, options)
}

