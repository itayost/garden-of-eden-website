/** What the server refused, or what still blocks publishing, one line each. */
export function BuilderErrors({ errors }: { errors: readonly string[] }) {
  return (
    <div role="alert" className="max-h-40 overflow-y-auto text-sm font-semibold leading-relaxed text-destructive">
      <ul>
        {errors.map((error, index) => (
          <li key={`${index}-${error}`}>{error}</li>
        ))}
      </ul>
    </div>
  );
}
