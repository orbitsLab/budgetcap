/** Message from a thrown error, or a generic prompt when it is not an Error. */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Please try again.';
}
