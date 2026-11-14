import type { RequestHandler, Response } from 'express';
import type { z } from 'zod';

type Schemas = {
  body?: z.ZodType;
  query?: z.ZodType;
  params?: z.ZodType;
};

type Validated<S extends Schemas> = {
  [K in keyof S]: S[K] extends z.ZodType ? z.output<S[K]> : never;
};

/**
 * Checks the request against zod schemas before the controller runs. A failure
 * reaches the error handler as a 400 with field details. Parsed values (trimmed,
 * coerced, defaults applied) are read back with `validated(response)`, because
 * Express 5 makes `request.query` read-only.
 */
export function validate<S extends Schemas>(schemas: S): RequestHandler {
  return (request, response, next) => {
    const parsed: Record<string, unknown> = {};
    for (const part of ['body', 'query', 'params'] as const) {
      const schema = schemas[part];
      if (schema) parsed[part] = schema.parse(request[part]);
    }
    response.locals.validated = parsed;
    next();
  };
}

/**
 * The values `validate()` parsed for this request. Pass the same schemas type:
 * `validated<typeof schemas>(response).body`.
 */
export function validated<S extends Schemas>(response: Response): Validated<S> {
  return response.locals.validated as Validated<S>;
}
