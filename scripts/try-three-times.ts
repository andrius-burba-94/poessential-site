/** Runs a request up to three times, so one dropped connection is not an alarm. Its error names what was read. */
export async function tryThreeTimes<T>(what: string, attempt: () => Promise<T>, pause = 10_000): Promise<T> {
  for (let n = 1; ; n++) {
    try {
      return await attempt();
    } catch (error) {
      if (n === 3) throw new Error(`${what}: ${(error as Error).message}`);
      await new Promise((resolve) => setTimeout(resolve, n * pause));
    }
  }
}
