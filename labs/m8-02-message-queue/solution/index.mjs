export class SimpleQueue {
  constructor(maxRetries = 3) {
    this.maxRetries = maxRetries;
    this.pending = [];
    this.dlq = [];
    this.completed = [];
  }

  enqueue(job) {
    this.pending.push({ ...job, attempts: 0 });
  }

  async processNext(handler) {
    const item = this.pending.shift();
    if (!item) return null;
    item.attempts += 1;
    try {
      await handler(item);
      this.completed.push(item);
      return { status: 'ACK', item };
    } catch (err) {
      item.lastError = err.message;
      if (item.attempts >= this.maxRetries) {
        this.dlq.push(item);
        return { status: 'DLQ', item };
      }
      this.pending.push(item);
      return { status: 'RETRY', item };
    }
  }
}
