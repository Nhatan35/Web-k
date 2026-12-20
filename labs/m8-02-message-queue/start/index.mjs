// TODO: Hoàn thiện hàng đợi có retry và DLQ (xem đáp án tại ../solution/index.mjs)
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
  async processNext(_handler) {
    throw new Error('TODO: implement processNext with retry & DLQ');
  }
}
