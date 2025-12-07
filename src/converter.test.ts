import { describe, it, expect } from 'vitest'
import { z } from 'zod'
import { JSONSchemaToZod, jsonSchemaToZod } from './converter.js'
import type { JSONSchema } from './types.js'

describe('JSONSchemaToZod', () => {
  describe('primitive types', () => {
    it('converts string type', () => {
      const schema = jsonSchemaToZod({ type: 'string' })
      
      expect(schema.parse('hello')).toBe('hello')
      expect(() => schema.parse(123)).toThrow()
    })

    it('converts number type', () => {
      const schema = jsonSchemaToZod({ type: 'number' })
      
      expect(schema.parse(42)).toBe(42)
      expect(schema.parse(3.14)).toBe(3.14)
      expect(() => schema.parse('42')).toThrow()
    })

    it('converts integer type', () => {
      const schema = jsonSchemaToZod({ type: 'integer' })
      
      expect(schema.parse(42)).toBe(42)
      expect(() => schema.parse(3.14)).toThrow()
    })

    it('converts boolean type', () => {
      const schema = jsonSchemaToZod({ type: 'boolean' })
      
      expect(schema.parse(true)).toBe(true)
      expect(schema.parse(false)).toBe(false)
      expect(() => schema.parse('true')).toThrow()
    })

    it('converts null type', () => {
      const schema = jsonSchemaToZod({ type: 'null' })
      
      expect(schema.parse(null)).toBe(null)
      expect(() => schema.parse(undefined)).toThrow()
    })
  })

  describe('string constraints', () => {
    it('validates minLength', () => {
      const schema = jsonSchemaToZod({ type: 'string', minLength: 3 })
      
      expect(schema.parse('hello')).toBe('hello')
      expect(() => schema.parse('hi')).toThrow()
    })

    it('validates maxLength', () => {
      const schema = jsonSchemaToZod({ type: 'string', maxLength: 5 })
      
      expect(schema.parse('hello')).toBe('hello')
      expect(() => schema.parse('hello world')).toThrow()
    })

    it('validates pattern', () => {
      const schema = jsonSchemaToZod({ type: 'string', pattern: '^[a-z]+$' })
      
      expect(schema.parse('hello')).toBe('hello')
      expect(() => schema.parse('Hello123')).toThrow()
    })

    it('validates email format', () => {
      const schema = jsonSchemaToZod({ type: 'string', format: 'email' })
      
      expect(schema.parse('user@example.com')).toBe('user@example.com')
      expect(() => schema.parse('not-an-email')).toThrow()
    })

    it('validates uuid format', () => {
      const schema = jsonSchemaToZod({ type: 'string', format: 'uuid' })
      
      expect(schema.parse('550e8400-e29b-41d4-a716-446655440000')).toBe('550e8400-e29b-41d4-a716-446655440000')
      expect(() => schema.parse('not-a-uuid')).toThrow()
    })

    it('validates uri format', () => {
      const schema = jsonSchemaToZod({ type: 'string', format: 'uri' })
      
      expect(schema.parse('https://example.com')).toBe('https://example.com')
      expect(() => schema.parse('not-a-url')).toThrow()
    })

    it('validates ipv4 format', () => {
      const schema = jsonSchemaToZod({ type: 'string', format: 'ipv4' })
      
      expect(schema.parse('192.168.1.1')).toBe('192.168.1.1')
      expect(schema.parse('10.0.0.1')).toBe('10.0.0.1')
      expect(schema.parse('255.255.255.255')).toBe('255.255.255.255')
      expect(() => schema.parse('256.1.1.1')).toThrow()
      expect(() => schema.parse('not-an-ip')).toThrow()
    })

    it('validates ipv6 format', () => {
      const schema = jsonSchemaToZod({ type: 'string', format: 'ipv6' })
      
      expect(schema.parse('2001:0db8:85a3:0000:0000:8a2e:0370:7334')).toBe('2001:0db8:85a3:0000:0000:8a2e:0370:7334')
      expect(schema.parse('::')).toBe('::')
      expect(() => schema.parse('not-an-ipv6')).toThrow()
    })
  })

  describe('number constraints', () => {
    it('validates minimum', () => {
      const schema = jsonSchemaToZod({ type: 'number', minimum: 0 })
      
      expect(schema.parse(0)).toBe(0)
      expect(schema.parse(100)).toBe(100)
      expect(() => schema.parse(-1)).toThrow()
    })

    it('validates maximum', () => {
      const schema = jsonSchemaToZod({ type: 'number', maximum: 100 })
      
      expect(schema.parse(100)).toBe(100)
      expect(() => schema.parse(101)).toThrow()
    })

    it('validates exclusiveMinimum', () => {
      const schema = jsonSchemaToZod({ type: 'number', exclusiveMinimum: 0 })
      
      expect(schema.parse(1)).toBe(1)
      expect(() => schema.parse(0)).toThrow()
    })

    it('validates exclusiveMaximum', () => {
      const schema = jsonSchemaToZod({ type: 'number', exclusiveMaximum: 100 })
      
      expect(schema.parse(99)).toBe(99)
      expect(() => schema.parse(100)).toThrow()
    })

    it('validates multipleOf', () => {
      const schema = jsonSchemaToZod({ type: 'number', multipleOf: 5 })
      
      expect(schema.parse(10)).toBe(10)
      expect(schema.parse(25)).toBe(25)
      expect(() => schema.parse(7)).toThrow()
    })
  })

  describe('object type', () => {
    it('converts simple object', () => {
      const schema = jsonSchemaToZod({
        type: 'object',
        properties: {
          name: { type: 'string' },
          age: { type: 'number' },
        },
      })
      
      expect(schema.parse({ name: 'John', age: 30 })).toEqual({ name: 'John', age: 30 })
      expect(schema.parse({ name: 'John' })).toEqual({ name: 'John' }) // age is optional
    })

    it('enforces required fields', () => {
      const schema = jsonSchemaToZod({
        type: 'object',
        properties: {
          name: { type: 'string' },
          email: { type: 'string' },
        },
        required: ['name', 'email'],
      })
      
      expect(schema.parse({ name: 'John', email: 'john@example.com' })).toEqual({ 
        name: 'John', 
        email: 'john@example.com' 
      })
      expect(() => schema.parse({ name: 'John' })).toThrow() // missing email
    })

    it('handles nested objects', () => {
      const schema = jsonSchemaToZod({
        type: 'object',
        properties: {
          user: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              profile: {
                type: 'object',
                properties: {
                  bio: { type: 'string' },
                },
              },
            },
            required: ['name'],
          },
        },
        required: ['user'],
      })
      
      const result = schema.parse({
        user: {
          name: 'John',
          profile: { bio: 'Developer' },
        },
      })
      
      expect(result.user.name).toBe('John')
      expect(result.user.profile?.bio).toBe('Developer')
    })

    it('handles additionalProperties: false (strict)', () => {
      const schema = jsonSchemaToZod({
        type: 'object',
        properties: {
          name: { type: 'string' },
        },
        additionalProperties: false,
      })
      
      expect(schema.parse({ name: 'John' })).toEqual({ name: 'John' })
      expect(() => schema.parse({ name: 'John', extra: 'field' })).toThrow()
    })

    it('handles additionalProperties: true (passthrough)', () => {
      const schema = jsonSchemaToZod({
        type: 'object',
        properties: {
          name: { type: 'string' },
        },
        additionalProperties: true,
      })
      
      const result = schema.parse({ name: 'John', extra: 'field' })
      expect(result).toEqual({ name: 'John', extra: 'field' })
    })
  })

  describe('array type', () => {
    it('converts simple array', () => {
      const schema = jsonSchemaToZod({
        type: 'array',
        items: { type: 'string' },
      })
      
      expect(schema.parse(['a', 'b', 'c'])).toEqual(['a', 'b', 'c'])
      expect(() => schema.parse([1, 2, 3])).toThrow()
    })

    it('validates minItems', () => {
      const schema = jsonSchemaToZod({
        type: 'array',
        items: { type: 'number' },
        minItems: 2,
      })
      
      expect(schema.parse([1, 2])).toEqual([1, 2])
      expect(() => schema.parse([1])).toThrow()
    })

    it('validates maxItems', () => {
      const schema = jsonSchemaToZod({
        type: 'array',
        items: { type: 'number' },
        maxItems: 3,
      })
      
      expect(schema.parse([1, 2, 3])).toEqual([1, 2, 3])
      expect(() => schema.parse([1, 2, 3, 4])).toThrow()
    })

    it('handles tuple (array of schemas)', () => {
      const schema = jsonSchemaToZod({
        type: 'array',
        items: [
          { type: 'string' },
          { type: 'number' },
          { type: 'boolean' },
        ],
      })
      
      expect(schema.parse(['hello', 42, true])).toEqual(['hello', 42, true])
    })

    it('converts array of objects', () => {
      const schema = jsonSchemaToZod({
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'number' },
            name: { type: 'string' },
          },
          required: ['id'],
        },
      })
      
      const result = schema.parse([
        { id: 1, name: 'First' },
        { id: 2, name: 'Second' },
      ])
      
      expect(result).toHaveLength(2)
      expect(result[0].id).toBe(1)
    })
  })

  describe('enum and const', () => {
    it('handles string enum', () => {
      const schema = jsonSchemaToZod({
        type: 'string',
        enum: ['active', 'inactive', 'pending'],
      })
      
      expect(schema.parse('active')).toBe('active')
      expect(schema.parse('pending')).toBe('pending')
      expect(() => schema.parse('unknown')).toThrow()
    })

    it('handles mixed enum', () => {
      const schema = jsonSchemaToZod({
        enum: ['yes', 'no', 1, 0],
      })
      
      expect(schema.parse('yes')).toBe('yes')
      expect(schema.parse(1)).toBe(1)
      expect(() => schema.parse('maybe')).toThrow()
    })

    it('handles const', () => {
      const schema = jsonSchemaToZod({
        const: 'fixed-value',
      })
      
      expect(schema.parse('fixed-value')).toBe('fixed-value')
      expect(() => schema.parse('other')).toThrow()
    })
  })

  describe('combinators', () => {
    it('handles oneOf', () => {
      const schema = jsonSchemaToZod({
        oneOf: [
          { type: 'string' },
          { type: 'number' },
        ],
      })
      
      expect(schema.parse('hello')).toBe('hello')
      expect(schema.parse(42)).toBe(42)
      expect(() => schema.parse(true)).toThrow()
    })

    it('handles anyOf (same as oneOf)', () => {
      const schema = jsonSchemaToZod({
        anyOf: [
          { type: 'string' },
          { type: 'null' },
        ],
      })
      
      expect(schema.parse('hello')).toBe('hello')
      expect(schema.parse(null)).toBe(null)
    })

    it('handles allOf (intersection)', () => {
      const schema = jsonSchemaToZod({
        allOf: [
          { type: 'object', properties: { a: { type: 'string' } }, required: ['a'] },
          { type: 'object', properties: { b: { type: 'number' } }, required: ['b'] },
        ],
      })
      
      expect(schema.parse({ a: 'hello', b: 42 })).toEqual({ a: 'hello', b: 42 })
    })
  })

  describe('nullable', () => {
    it('handles nullable field', () => {
      const schema = jsonSchemaToZod({
        type: 'string',
        nullable: true,
      })
      
      expect(schema.parse('hello')).toBe('hello')
      expect(schema.parse(null)).toBe(null)
    })

    it('handles array type with null', () => {
      const schema = jsonSchemaToZod({
        type: ['string', 'null'],
      })
      
      expect(schema.parse('hello')).toBe('hello')
      expect(schema.parse(null)).toBe(null)
    })
  })

  describe('metadata', () => {
    it('applies description', () => {
      const schema = jsonSchemaToZod({
        type: 'string',
        description: 'A user name',
      })
      
      expect(schema.description).toBe('A user name')
    })

    it('applies default value', () => {
      const schema = jsonSchemaToZod({
        type: 'string',
        default: 'anonymous',
      })
      
      expect(schema.parse(undefined)).toBe('anonymous')
    })
  })

  describe('$ref resolution', () => {
    it('resolves $defs references', () => {
      const schema = jsonSchemaToZod({
        type: 'object',
        properties: {
          user: { $ref: '#/$defs/User' },
        },
        $defs: {
          User: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              email: { type: 'string', format: 'email' },
            },
            required: ['name'],
          },
        },
      })
      
      const result = schema.parse({
        user: { name: 'John', email: 'john@example.com' },
      })
      
      expect(result.user.name).toBe('John')
    })

    it('resolves definitions references', () => {
      const schema = jsonSchemaToZod({
        type: 'object',
        properties: {
          status: { $ref: '#/definitions/Status' },
        },
        definitions: {
          Status: {
            type: 'string',
            enum: ['active', 'inactive'],
          },
        },
      })
      
      expect(schema.parse({ status: 'active' })).toEqual({ status: 'active' })
    })
  })

  describe('options', () => {
    it('allOptional makes all fields optional', () => {
      const schema = jsonSchemaToZod(
        {
          type: 'object',
          properties: {
            name: { type: 'string' },
            email: { type: 'string' },
          },
          required: ['name', 'email'],
        },
        { allOptional: true },
      )
      
      // Should pass even with missing required fields
      expect(schema.parse({})).toEqual({})
      expect(schema.parse({ name: 'John' })).toEqual({ name: 'John' })
    })

    it('passthrough allows extra properties', () => {
      const schema = jsonSchemaToZod(
        {
          type: 'object',
          properties: {
            name: { type: 'string' },
          },
        },
        { passthrough: true },
      )
      
      const result = schema.parse({ name: 'John', extra: 'value' })
      expect(result).toEqual({ name: 'John', extra: 'value' })
    })
  })

  describe('class API', () => {
    it('JSONSchemaToZod.convert works the same as function', () => {
      const jsonSchema: JSONSchema = {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          name: { type: 'string' },
        },
        required: ['id'],
      }
      
      const schema = JSONSchemaToZod.convert(jsonSchema)
      
      expect(schema.parse({ id: 1, name: 'Test' })).toEqual({ id: 1, name: 'Test' })
      expect(schema.parse({ id: 2 })).toEqual({ id: 2 })
      expect(() => schema.parse({ name: 'Missing ID' })).toThrow()
    })
  })

  describe('real-world examples', () => {
    it('converts a user profile schema', () => {
      const schema = jsonSchemaToZod({
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          username: { type: 'string', minLength: 3, maxLength: 20 },
          age: { type: 'integer', minimum: 0, maximum: 150 },
          role: { type: 'string', enum: ['admin', 'user', 'guest'] },
          tags: { type: 'array', items: { type: 'string' }, minItems: 0 },
          metadata: { type: 'object', additionalProperties: true },
        },
        required: ['id', 'email', 'username'],
      })
      
      const validUser = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        email: 'user@example.com',
        username: 'johndoe',
        age: 30,
        role: 'user',
        tags: ['developer', 'typescript'],
        metadata: { theme: 'dark' },
      }
      
      expect(schema.parse(validUser)).toEqual(validUser)
    })

    it('converts an API request schema', () => {
      const schema = jsonSchemaToZod({
        type: 'object',
        properties: {
          method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'DELETE'] },
          endpoint: { type: 'string', pattern: '^/api/' },
          body: { 
            oneOf: [
              { type: 'object' },
              { type: 'null' },
            ],
          },
          headers: {
            type: 'object',
            additionalProperties: { type: 'string' },
          },
        },
        required: ['method', 'endpoint'],
      })
      
      expect(schema.parse({
        method: 'POST',
        endpoint: '/api/users',
        body: { name: 'John' },
        headers: { 'Content-Type': 'application/json' },
      })).toBeTruthy()
    })
  })
})

