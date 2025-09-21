# Copilot Instructions for AI Agents

## Project Overview
- This project is a [NestJS](https://nestjs.com/) backend using TypeScript, with GraphQL (Apollo) and PostgreSQL (TypeORM) integration.
- The entry point is `src/main.ts`, which bootstraps the NestJS app with `AppModule`.
- The main module (`src/app.module.ts`) configures GraphQL (auto schema, playground enabled) and TypeORM (PostgreSQL, auto entity loading, schema sync).
- The default controller (`src/app.controller.ts`) exposes a root GET endpoint returning a string from `AppService`.

## Key Patterns & Conventions
- All business logic is placed in services (see `AppService`). Controllers should delegate to services.
- GraphQL schema is auto-generated from code (no SDL files needed).
- TypeORM entities are auto-loaded; no need to manually import them in the module.
- Environment variables are used for DB and server config. See `.env` for overrides.
- Use dependency injection for all services and providers.

## Developer Workflows
- **Start server:** `npm run start` (default port 3000, override with `PORT` env var)
- **Run tests:** `npm run test` (Jest, see `app.controller.spec.ts` for example)
- **Debug:** Use VS Code's built-in debugger for Node.js/NestJS.
- **GraphQL Playground:** Available at `/graphql` when server is running.

## Integration Points
- **Database:** PostgreSQL via TypeORM. Connection config is in `AppModule` and `.env`.
- **GraphQL:** Apollo driver, auto schema, playground enabled.

## Example: Adding a New Feature
1. Create a new service in `src/` (e.g., `user.service.ts`).
2. Add a controller or resolver as needed.
3. Register the service/controller in `AppModule`.
4. Add tests in `*.spec.ts` files.

## References
- Main entry: `src/main.ts`
- Module config: `src/app.module.ts`
- Example controller: `src/app.controller.ts`
- Example service: `src/app.service.ts`
- Example test: `src/app.controller.spec.ts`

## Project-Specific Notes
- All code is TypeScript.
- No custom code generation or build steps beyond NestJS defaults.
- No frontend code in this repo.

---
For more, see [NestJS docs](https://docs.nestjs.com/) and [TypeORM docs](https://typeorm.io/).