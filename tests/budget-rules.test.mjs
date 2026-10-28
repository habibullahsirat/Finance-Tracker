import test from "node:test";
import assert from "node:assert/strict";
import { categoryDeletionBlock } from "../lib/transactions/rules.mjs";

test("category deletion is blocked while a budget references it", () => {
  assert.equal(categoryDeletionBlock({ isDefault: false, transactionCount: 0, budgetCount: 1 }), "Delete or reassign its budgets before deleting this category.");
});
