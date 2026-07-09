import { describe, it, expect, vi, beforeEach } from "vitest";
import { addToQueue, removeFromQueue, getQueueTrackingIds } from "./review-queue.usecase.js";
import * as queueRepo from "../repositories/review-queue.repository.js";

vi.mock("../repositories/review-queue.repository.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../repositories/review-queue.repository.js")>();
  return { ...actual, readQueue: vi.fn(), writeQueue: vi.fn() };
});

describe("addToQueue", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("appends a new trackingId", async () => {
    vi.mocked(queueRepo.readQueue).mockResolvedValue({ trackingIds: ["a"], etag: "1" });
    vi.mocked(queueRepo.writeQueue).mockResolvedValue(undefined);

    await addToQueue("b");

    expect(queueRepo.writeQueue).toHaveBeenCalledWith(["a", "b"], "1");
  });

  it("does not duplicate an already-queued trackingId", async () => {
    vi.mocked(queueRepo.readQueue).mockResolvedValue({ trackingIds: ["a"], etag: "1" });
    vi.mocked(queueRepo.writeQueue).mockResolvedValue(undefined);

    await addToQueue("a");

    expect(queueRepo.writeQueue).toHaveBeenCalledWith(["a"], "1");
  });

  it("retries on ETag conflict", async () => {
    vi.mocked(queueRepo.readQueue)
      .mockResolvedValueOnce({ trackingIds: ["a"], etag: "1" })
      .mockResolvedValueOnce({ trackingIds: ["a", "x"], etag: "2" });
    vi.mocked(queueRepo.writeQueue)
      .mockRejectedValueOnce(new queueRepo.QueueConflictError("conflict"))
      .mockResolvedValueOnce(undefined);

    await addToQueue("b");

    expect(queueRepo.writeQueue).toHaveBeenCalledTimes(2);
    expect(queueRepo.writeQueue).toHaveBeenNthCalledWith(2, ["a", "x", "b"], "2");
  });
});

describe("removeFromQueue", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("removes the given trackingId", async () => {
    vi.mocked(queueRepo.readQueue).mockResolvedValue({ trackingIds: ["a", "b", "c"], etag: "1" });
    vi.mocked(queueRepo.writeQueue).mockResolvedValue(undefined);

    await removeFromQueue("b");

    expect(queueRepo.writeQueue).toHaveBeenCalledWith(["a", "c"], "1");
  });
});

describe("getQueueTrackingIds", () => {
  it("returns the current queue contents", async () => {
    vi.mocked(queueRepo.readQueue).mockResolvedValue({ trackingIds: ["a", "b"], etag: "1" });

    await expect(getQueueTrackingIds()).resolves.toEqual(["a", "b"]);
  });
});
