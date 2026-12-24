import test from "node:test";
import assert from "node:assert/strict";
import { canViewContent, type ContentAccess } from "../src/content-visibility";

test("community posts are public, but invalid ownership fails closed", () => {
  const post: ContentAccess = { kind: "community", authorId: "owner" };
  for (const viewer of [null, "owner", "member"]) assert.equal(canViewContent(post, viewer), true);
  assert.equal(canViewContent({ ...post, authorId: "" }, null), false);
});

test("limited posts are restricted to the owner and explicitly approved members", () => {
  const post: ContentAccess = { kind: "limited", authorId: "owner", approvedAudienceIds: ["member"] };
  assert.equal(canViewContent(post, "owner"), true);
  assert.equal(canViewContent(post, "member"), true);
  assert.equal(canViewContent(post, "stranger"), false);
  assert.equal(canViewContent(post, null), false);
  assert.equal(canViewContent({ ...post, approvedAudienceIds: [] }, "member"), false);
});

test("drafts and private journals are author-only, even for an approved community member", () => {
  for (const kind of ["draft", "private_journal"] as const) {
    const entry: ContentAccess = { kind, authorId: "owner" };
    assert.equal(canViewContent(entry, "owner"), true);
    assert.equal(canViewContent(entry, "member"), false);
    assert.equal(canViewContent(entry, null), false);
  }
});
