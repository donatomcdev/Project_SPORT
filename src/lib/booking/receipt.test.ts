import { describe, expect, it } from "vitest";

import { receiptPath, validateReceipt } from "./receipt";

describe("receipts", () => {
  it("accepts images and PDFs up to 5 MB", () => {
    expect(validateReceipt({ type: "image/png", size: 1000 })).toBeNull();
    expect(validateReceipt({ type: "application/pdf", size: 5 * 1024 * 1024 })).toBeNull();
    expect(validateReceipt({ type: "image/gif", size: 10 })).toMatch(/JPG/);
    expect(validateReceipt({ type: "image/jpeg", size: 6 * 1024 * 1024 })).toMatch(/5 MB/);
  });

  it("builds the path inside the user's folder", () => {
    expect(receiptPath("u1", "b1", "image/jpeg", 42)).toBe("u1/b1-42.jpg");
  });
});
