import { describe, expect, it } from "vitest";
import { getIssueTemplateDraft, ISSUE_TEMPLATES } from "../issueTemplates";

describe("issue templates", () => {
  it("provides an editable Bug Report draft", () => {
    expect(getIssueTemplateDraft("bug-report")).toEqual({
      summary: "Bug: ",
      description: expect.stringContaining("## Steps to reproduce"),
    });
  });

  it("provides an editable Feature Request draft", () => {
    expect(getIssueTemplateDraft("feature-request")).toEqual({
      summary: "Feature: ",
      description: expect.stringContaining("## Proposed solution"),
    });
  });

  it("returns an empty draft for the blank issue option", () => {
    expect(getIssueTemplateDraft("")).toEqual({ summary: "", description: "" });
  });

  it("exposes the two built-in templates", () => {
    expect(ISSUE_TEMPLATES.map(({ name }) => name)).toEqual([
      "Bug Report",
      "Feature Request",
    ]);
  });
});
