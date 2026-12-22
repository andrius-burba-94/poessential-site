// Prints a GitHub Actions warning line for every "rate-limited" note a test leaves, so an outside
// link GitHub would not let the tests check shows in the CI run. Playwright's own github reporter
// prints only failures, and a test's own console output is not shown for a passing test.
import type { Reporter, TestCase, TestResult } from "@playwright/test/reporter";

export default class WarningsReporter implements Reporter {
  printsToStdio() {
    return false;
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const notes = new Set(
      [...test.annotations, ...result.annotations]
        .filter((a) => a.type === "rate-limited" && a.description)
        .map((a) => a.description),
    );
    for (const note of notes) console.log(`::warning title=Outside link not checked::${note}`);
  }
}
