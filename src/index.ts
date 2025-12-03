/**
 * Zodify - Convert JSON Schema to Zod schemas at runtime
 * 
 * A lightweight library for dynamically generating Zod schemas from JSON Schema.
 * Supports Zod v3 and v4 without version conflicts.
 * 
 * @example
 * ```typescript
 * import { JSONSchemaToZod, jsonSchemaToZod } from 'zodify'
 * 
 * // Using the class
 * const schema = JSONSchemaToZod.convert({
 *   type: 'object',
 *   properties: {
 *     name: { type: 'string' },
 *     age: { type: 'number', minimum: 0 },
 *   },
 *   required: ['name'],
 * })
 * 
 * // Using the function
 * const schema2 = jsonSchemaToZod({
 *   type: 'string',
 *   format: 'email',
 * })
 * 
 * // Validate data
 * schema.parse({ name: 'John', age: 30 })
 * ```
 * 
 * @packageDocumentation
 */

export { JSONSchemaToZod, jsonSchemaToZod } from './converter.js'
export type {
  JSONSchema,
  JSONSchemaType,
  JSONSchemaStringFormat,
  ConvertOptions,
} from './types.js'

