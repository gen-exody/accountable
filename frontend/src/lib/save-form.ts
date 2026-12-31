import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { ApiError, messageOf } from "@/api/client";

/** Puts each problem from the backend beside its field, and keeps what was typed. Anything else is shown below the fields. */
export function showProblems<T extends FieldValues>(
  form: Pick<UseFormReturn<T>, "getValues" | "setError">,
  error: unknown,
  fieldNames: Partial<Record<string, Path<T>>> = {},
) {
  const problems = Object.entries(error instanceof ApiError ? error.fields : {}).map(([field, message]) => ({
    name: fieldNames[field] ?? (field as Path<T>),
    message,
  }));
  const isInForm = ({ name }: { name: string }) => name in form.getValues();
  const beside = problems.filter(isInForm);
  const others = problems.filter((problem) => !isInForm(problem)).map(({ message }) => message);

  beside.forEach(({ name, message }, index) => form.setError(name, { message }, { shouldFocus: index === 0 }));
  const below = beside.length ? others.join(" ") : messageOf(error);
  if (below) form.setError("root", { message: below });
}
