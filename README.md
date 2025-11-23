# TypeScript Practice

TypeScript practice project with type annotations for various functions and classes.

## Setup

This project demonstrates TypeScript type annotations and strict mode compilation.

## Installation

```bash
# Install dependencies
npm install

# Build TypeScript to JavaScript
npm run build

# Run the compiled code
npm run start

# Or build and run in one command
npm run build && npm run start
```

## Project Structure

```
typescript-practice/
├── src/
│   └── index.ts       # Source TypeScript file with all exercises
├── dist/              # Compiled JavaScript output
│   ├── index.js       # Compiled JavaScript
│   └── index.d.ts     # Type declarations
├── tsconfig.json      # TypeScript configuration
└── package.json       # Project configuration
```

## TypeScript Configuration

The project uses **strict mode** (`"strict": true`) which includes:
- `noImplicitAny`
- `strictNullChecks`
- `strictFunctionTypes`
- `strictPropertyInitialization`
- `noImplicitThis`
- `alwaysStrict`

## Exercises

### 1. `getFirstWord(a: string): number`
Returns the length of the first word in a string.

### 2. `getUserNamings(a: User): UserNamings`
Returns fullname and initials from a user object with `name` and `surname`.

### 3. `getAllProductNames(a?: ProductsContainer): string[]`
Gets all product names using optional chaining. Returns empty array if no products.

### 4.1 `hey(a: PetWithName): string`
Greets an object with a `name()` method. Uses index signature to allow additional properties.

### 4.2 `hey2(abstractPet: Pet): string`
Works with abstract `Pet` class. Demonstrates class inheritance with `Cat` and `Dog`.

### 4.3 `hey3(a: PetUnion): string`
Uses discriminated union types (`CatPet | DogPet`) to handle different pet types.

### 5. `stringEntries(a: Record<string, any> | any[]): string[]`
Accepts either a `Record` object or an array. Uses type guards to handle both cases.

### 6. `world(a: number): Promise<string>` & `hello(): Promise<string>`
Demonstrates async/await and Promise types in TypeScript.

## Type Safety Features Demonstrated

- **Explicit Types**: Function parameters and return types are explicitly annotated
- **Interface Definitions**: Using interfaces for object shapes
- **Abstract Classes**: Abstract base classes with inheritance
- **Discriminated Unions**: Using `type` property for type narrowing
- **Optional Chaining**: Safe property access with `?.`
- **Index Signatures**: Allowing additional properties with `[key: string]: any`
- **Generic Types**: Using `Record<string, any>` for key-value pairs
- **Async/Promise Types**: Typing async functions and Promises

## Scripts

- `npm run build` - Compiles TypeScript to JavaScript (removes `dist` folder first)
- `npm run start` - Runs the compiled JavaScript
- `npm run build && npm run start` - Builds and runs in one command

## Notes

- Uses `rimraf` for cross-platform directory deletion in the build script
- Output directory is `./dist` as configured in `tsconfig.json`
- Source directory is `./src` as configured in `tsconfig.json`
- Strict mode is enabled for maximum type safety

