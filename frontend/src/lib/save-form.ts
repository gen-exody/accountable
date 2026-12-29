import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { ApiError, messageOf } from "@/api/client";

/** Puts each problem from the backend beside its field, and keeps what was typed. Anything else is shown below the fields. */
export function showProblems<T extends FieldValues>(
  form: UseFormReturn<T, unknown, never> | UseFormReturn<T, unknown, any>,
  error: unknown,
  fieldNames: Partial<Record<string, Path<T>>> = {},
) {
  const problems = error instanceof ApiError ? Object.entries(error.fields) : [];
  const known = problems.flatMap(([field, message]) => {
    const name = fieldNames[field] ?? (field as Path<T>);
    return name in form.getValues() ? [{ name, message }] : [];
  });
  known.forEach(({ name, message }, index) => form.setError(name, { message }, { shouldFocus: index === 0 }));
  if (!known.length) form.setError("root", { message: messageOf(error) });
}
