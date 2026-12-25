// A step that can't work however often it is tried: a missing file, a bad
// address, an app the person paused. These are never retried.
export class StepError extends Error {
  constructor(message) {
    super(message);
    this.fatal = true;
  }
}
