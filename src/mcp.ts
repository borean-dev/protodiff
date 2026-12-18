import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { diffProto, fails } from './engine/diff.ts';
import { formats, formatReport, type Format } from './engine/export.ts';

const inputs = {
  oldProto: { type: 'string', description: 'Baseline .proto source' },
  newProto: { type: 'string', description: 'Candidate .proto source' },
};
const tools = [
  {
    name: 'diff_proto_schemas',
    description:
      'Compare two proto2/3 schemas including gRPC services. Returns a report in the requested format.',
    inputSchema: {
      type: 'object',
      required: Object.keys(inputs),
      properties: { ...inputs, format: { type: 'string', enum: formats, default: 'json' } },
      additionalProperties: false,
    },
  },
  {
    name: 'check_proto_compatibility',
    description: 'Check a schema against a breaking or risky gate. Returns compatible, summary and findings.',
    inputSchema: {
      type: 'object',
      required: Object.keys(inputs),
      properties: { ...inputs, failOn: { type: 'string', enum: ['breaking', 'risky'], default: 'breaking' } },
      additionalProperties: false,
    },
  },
];
interface RequestMessage {
  id?: string | number | null;
  method?: string;
  jsonrpc?: string;
  params?: {
    protocolVersion?: string;
    name?: string;
    arguments?: { oldProto?: string; newProto?: string; format?: Format; failOn?: 'breaking' | 'risky' };
  };
}
function handle(msg: RequestMessage) {
  const base = { jsonrpc: '2.0', id: msg?.id ?? null };
  if (msg?.jsonrpc !== '2.0' || typeof msg.method !== 'string')
    return { ...base, error: { code: -32600, message: 'Invalid Request' } };
  if (!Object.hasOwn(msg, 'id')) return;
  const params = msg.params ?? {};
  switch (msg.method) {
    case 'initialize': {
      const protocolVersion = ['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25'].includes(
        params.protocolVersion ?? '',
      )
        ? params.protocolVersion
        : '2025-11-25';
      return {
        ...base,
        result: {
          protocolVersion,
          capabilities: { tools: {} },
          serverInfo: { name: 'protodiff', version: '1.0.0' },
        },
      };
    }
    case 'ping':
      return { ...base, result: {} };
    case 'tools/list':
      return { ...base, result: { tools } };
    case 'tools/call': {
      if (!tools.some((t) => t.name === params.name))
        return { ...base, error: { code: -32602, message: 'Unknown tool' } };
      const { oldProto, newProto, format = 'json', failOn = 'breaking' } = params.arguments ?? {};
      if (
        typeof oldProto !== 'string' ||
        typeof newProto !== 'string' ||
        !formats.includes(format) ||
        !['breaking', 'risky'].includes(failOn)
      ) {
        return {
          ...base,
          error: { code: -32602, message: 'Expected oldProto, newProto and a valid format or failOn' },
        };
      }
      try {
        const report = diffProto(oldProto, newProto);
        const text =
          params.name === 'diff_proto_schemas'
            ? formatReport(report, format)
            : JSON.stringify({
                compatible: !fails(report, failOn),
                summary: report.summary,
                findings: report.findings,
              });
        return { ...base, result: { content: [{ type: 'text', text }] } };
      } catch (error) {
        return { ...base, result: { isError: true, content: [{ type: 'text', text: String(error) }] } };
      }
    }
    default:
      return { ...base, error: { code: -32601, message: 'Method not found' } };
  }
}
export function serveMcp() {
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
  input.on('line', (line) => {
    let request;
    try {
      request = JSON.parse(line);
    } catch {
      console.log(
        JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }),
      );
      return;
    }
    const response = handle(request);
    if (response) console.log(JSON.stringify(response));
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) serveMcp();
