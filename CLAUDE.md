# Noteworthy

## Render Deployment

Before calling any Render MCP tools (e.g., `list_services`, `list_deploys`), always call `list_workspaces` first to ensure a workspace is selected. The workspace and service IDs are in `.claude/render-ids.md`, which is git-ignored and exists only on Alex's machine. Auto-deploy is enabled on the `master` branch, so pushing to master triggers a deploy.
