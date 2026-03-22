/**
 * Simple in-memory FIFO job queue.
 *
 * Processes one job at a time.  Each job handler is responsible for its own
 * internal concurrency (e.g. running Playwright pages in parallel).
 *
 * Intentionally avoids Redis / BullMQ to keep infrastructure requirements
 * minimal.  Can be swapped for BullMQ later with no changes to call sites.
 */

type Handler<T> = (data: T) => Promise<void>;

export class InMemoryQueue<T> {
  private readonly name: string;
  private readonly pending: T[] = [];
  private handler: Handler<T> | null = null;
  private busy = false;

  constructor(name: string) {
    this.name = name;
  }

  /** Register the job handler.  Must be called once before jobs are added. */
  process(handler: Handler<T>): void {
    this.handler = handler;
    this.drain();
  }

  /** Enqueue a job.  `jobName` is unused but mirrors the BullMQ API. */
  add(_jobName: string, data: T): void {
    this.pending.push(data);
    this.drain();
  }

  private drain(): void {
    if (this.busy || !this.handler || this.pending.length === 0) return;
    this.busy = true;
    const data = this.pending.shift()!;
    this.handler(data)
      .catch((err) =>
        console.error(`[queue:${this.name}] unhandled error:`, err),
      )
      .finally(() => {
        this.busy = false;
        this.drain();
      });
  }
}
