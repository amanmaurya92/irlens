export class QueueFullError extends Error {
  constructor(message = "Compile worker queue is full. Please retry shortly.") {
    super(message);
    this.name = "QueueFullError";
  }
}

interface PendingTask<T> {
  run: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (err: unknown) => void;
}

export class BoundedWorkerPool {
  private activeCount = 0;
  private completedCount = 0;
  private rejectedCount = 0;
  private readonly queue: PendingTask<unknown>[] = [];

  constructor(
    private readonly concurrency: number,
    private readonly maxQueue: number
  ) {
    if (concurrency < 1) {
      throw new Error("Worker pool concurrency must be >= 1");
    }
    if (maxQueue < 0) {
      throw new Error("Worker pool maxQueue must be >= 0");
    }
  }

  submit<T>(task: () => Promise<T>): Promise<T> {
    if (this.activeCount < this.concurrency) {
      return this.execute(task);
    }

    if (this.queue.length >= this.maxQueue) {
      this.rejectedCount += 1;
      return Promise.reject(new QueueFullError());
    }

    return new Promise<T>((resolve, reject) => {
      this.queue.push({
        run: task as () => Promise<unknown>,
        resolve: resolve as (value: unknown) => void,
        reject,
      });
    });
  }

  private async execute<T>(task: () => Promise<T>): Promise<T> {
    this.activeCount += 1;
    try {
      const result = await task();
      this.completedCount += 1;
      return result;
    } finally {
      this.activeCount -= 1;
      this.drainNext();
    }
  }

  private drainNext(): void {
    while (this.activeCount < this.concurrency && this.queue.length > 0) {
      const next = this.queue.shift();
      if (!next) return;
      this.execute(next.run).then(next.resolve, next.reject);
    }
  }

  stats() {
    return {
      concurrency: this.concurrency,
      active: this.activeCount,
      queued: this.queue.length,
      maxQueue: this.maxQueue,
      completedJobs: this.completedCount,
      rejectedJobs: this.rejectedCount,
    };
  }
}
