import { Transform, TransformFnParams } from 'class-transformer';

export function Trimmed(): PropertyDecorator {
  return Transform(
    ({ value }: TransformFnParams) =>
      typeof value === 'string' ? value.trim() : value,
    { toClassOnly: true }
  );
}
