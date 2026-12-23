/** A tab that could not be read, in its place. */
export function RetentionLoadError({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-destructive">
      {message}
    </p>
  );
}
