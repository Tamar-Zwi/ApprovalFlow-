import { readQueue, writeQueue, QueueConflictError } from "../repositories/review-queue.repository.js";

const MAX_ATTEMPTS = 5;

async function mutateQueue(mutate: (current: string[]) => string[]): Promise<void> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const current = await readQueue();
    const next = mutate(current.trackingIds);

    try {
      await writeQueue(next, current.etag);
      return;
    } catch (err) {
      if (err instanceof QueueConflictError && attempt < MAX_ATTEMPTS) {
        continue;
      }
      throw err;
    }
  }
}

export async function addToQueue(trackingId: string): Promise<void> {
  await mutateQueue((current) => (current.includes(trackingId) ? current : [...current, trackingId]));
}

export async function removeFromQueue(trackingId: string): Promise<void> {
  await mutateQueue((current) => current.filter((id) => id !== trackingId));
}

export async function getQueueTrackingIds(): Promise<string[]> {
  const { trackingIds } = await readQueue();
  return trackingIds;
}
