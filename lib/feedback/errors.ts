/** Only deliberate, patient-facing failures may cross the server action boundary. */
export class FeedbackError extends Error {
  constructor(message: string, readonly requiresReplacement = false) {
    super(message)
    this.name = 'FeedbackError'
  }
}
