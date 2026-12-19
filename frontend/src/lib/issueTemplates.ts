export interface IssueTemplateDraft {
  summary: string;
  description: string;
}

export const ISSUE_TEMPLATES = [
  {
    id: "bug-report",
    name: "Bug Report",
    summary: "Bug: ",
    description:
      "## What happened?\n\n## Steps to reproduce\n1. \n\n## Expected behavior\n\n## Actual behavior\n\n## Environment\n",
  },
  {
    id: "feature-request",
    name: "Feature Request",
    summary: "Feature: ",
    description:
      "## Problem\n\n## Proposed solution\n\n## Alternatives considered\n\n## Additional context\n",
  },
] as const;

export function getIssueTemplateDraft(templateId: string): IssueTemplateDraft {
  const template = ISSUE_TEMPLATES.find(({ id }) => id === templateId);
  return template
    ? { summary: template.summary, description: template.description }
    : { summary: "", description: "" };
}
