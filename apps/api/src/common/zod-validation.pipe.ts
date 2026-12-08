import { PipeTransform, UnprocessableEntityException } from '@nestjs/common';
import type { ZodError, ZodTypeAny, z } from 'zod';

/** First message per field, keyed by dotted path: { "phone": "Enter a valid phone number…" } */
export function toFieldErrors(error: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

export function validationError(errors: Record<string, string>): UnprocessableEntityException {
  return new UnprocessableEntityException({
    statusCode: 422,
    message: 'Please check the highlighted fields.',
    errors,
  });
}

export class ZodValidationPipe<T extends ZodTypeAny> implements PipeTransform<
  unknown,
  z.output<T>
> {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.output<T> {
    const result = this.schema.safeParse(value ?? {});
    if (!result.success) throw validationError(toFieldErrors(result.error));
    return result.data;
  }
}
