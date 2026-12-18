# ProtoDiff

> Catch wire-breaking Protobuf and gRPC schema changes in CI with SARIF, GitHub annotations, and MCP.

**Live Browser Tool, Rule Docs & Hosted Team Workspaces:** [https://protodiff.borean.dev](https://protodiff.borean.dev)

## Quick Start (CLI)

```bash
bun run src/cli.ts --help
```

## GitHub Action

```yaml
- uses: borean-dev/protodiff@v1
```

## Model Context Protocol (MCP) Server

Run natively over stdio under Node (`node` via the `.mcpb` Desktop Extension in Releases) or `bun run src/mcp.ts`:

- `diff_proto_schemas`
- `check_proto_compatibility`

## Zero Dependencies

Pure TypeScript engine and MCP stdio server — zero runtime npm dependencies.

## License

MIT — © 2026 [Borea](https://borean.dev)
