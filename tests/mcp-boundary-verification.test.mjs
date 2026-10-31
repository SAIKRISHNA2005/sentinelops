/**
 * Automated Verification Suite: Read-Only Model Context Protocol (MCP) Boundary
 * Traceability: Spec Appendix O.2, §15, ADR-007, docs/mcp.md
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 *
 * Invariants Tested:
 * 1. Default disabled: MCP_ENABLED is false by contract.
 * 2. Strictly read-only: Mutating tools are rejected.
 * 3. Local stdio transport: Remote network transports (MCP_REMOTE_ENABLED) are disabled.
 * 4. Agent revocation: Revoked agent identities cannot execute MCP tools.
 * 5. Task-to-job mapping: Synchronous fallback mapping to background_jobs table.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';

import { McpServer } from '../services/mcp/src/mcp-server.ts';
import { AgentIdentityService, ToolRegistry } from '../packages/agent-runtime/src/index.ts';
import {
  ALLOWED_READ_ONLY_MCP_TOOLS,
  FORBIDDEN_MUTATING_MCP_TOOLS,
} from '../packages/contracts/src/index.ts';

describe('Suite: Model Context Protocol (MCP) Read-Only Boundary Scaffolding', async () => {
  it('should be disabled by default when MCP_ENABLED is not set', async () => {
    delete process.env.MCP_ENABLED;
    const server = new McpServer();
    assert.strictEqual(server.isEnabled(), false);

    assert.throws(
      () => {
        server.listTools();
      },
      (err) => {
        assert.ok(err.message.includes('disabled by contract'));
        return true;
      }
    );

    const callResult = await server.callTool({
      tool: 'get_incident',
      arguments: { incidentId: '12345678-1234-4234-8234-123456789abc' },
    });
    assert.strictEqual(callResult.isError, true);
    assert.ok(callResult.content[0].text.includes('disabled by contract'));
  });

  it('should enforce stdio transport and read-only configuration when enabled', async () => {
    const server = new McpServer({ enabled: true });
    assert.strictEqual(server.isEnabled(), true);

    const config = server.getConfig();
    assert.strictEqual(config.transport, 'stdio');
    assert.strictEqual(config.readOnly, true);
    assert.strictEqual(config.remoteEnabled, false);

    const tools = server.listTools();
    assert.strictEqual(tools.length, ALLOWED_READ_ONLY_MCP_TOOLS.length);
    for (const tool of tools) {
      assert.strictEqual(tool.readOnly, true);
      assert.ok(ALLOWED_READ_ONLY_MCP_TOOLS.includes(tool.name));
    }
  });

  it('should allow read-only tool execution through tool registry', async () => {
    const registry = new ToolRegistry();
    const server = new McpServer({ enabled: true, toolRegistry: registry });

    const response = await server.callTool({
      tool: 'get_incident',
      arguments: { incidentId: '12345678-1234-4234-8234-123456789abc' },
    });

    assert.strictEqual(response.isError, false);
    assert.ok(response.content.length > 0);
  });

  it('should strictly reject all mutating tools', async () => {
    const server = new McpServer({ enabled: true });

    for (const mutatingTool of FORBIDDEN_MUTATING_MCP_TOOLS) {
      const response = await server.callTool({
        tool: mutatingTool,
        arguments: { planId: 'plan-123', action: 'rollback' },
      });

      assert.strictEqual(response.isError, true);
      assert.ok(
        response.content[0].text.includes('mutating action') ||
        response.content[0].text.includes('Forbidden')
      );
    }
  });

  it('should reject unallowlisted arbitrary tools', async () => {
    const server = new McpServer({ enabled: true });

    const response = await server.callTool({
      tool: 'arbitrary_shell_exec',
      arguments: { command: 'rm -rf /' },
    });

    assert.strictEqual(response.isError, true);
    assert.ok(response.content[0].text.includes('not allowlisted'));
  });

  it('should reject tool call if agent identity is revoked', async () => {
    const identityService = new AgentIdentityService();
    const server = new McpServer({ enabled: true, identityService });

    // Revoke agent
    identityService.revokeIdentity('sentinel-investigator');

    const response = await server.callTool({
      tool: 'get_incident',
      arguments: { incidentId: 'inc-123' },
      agentId: 'sentinel-investigator',
    });

    assert.strictEqual(response.isError, true);
    assert.ok(response.content[0].text.includes('revoked or not authorized'));
  });

  it('should map MCP tasks to background job IDs synchronously', async () => {
    const server = new McpServer({ enabled: true });
    const taskId = '11111111-1111-4111-8111-111111111111';
    const jobId = '22222222-2222-4222-8222-222222222222';

    const mapping = server.mapTaskToJob(taskId, jobId);
    assert.strictEqual(mapping.taskId, taskId);
    assert.strictEqual(mapping.jobId, jobId);
    assert.strictEqual(mapping.status, 'pending');
    assert.ok(mapping.resultResourceUri.includes(jobId));

    const retrieved = server.getTaskStatus(taskId);
    assert.deepStrictEqual(retrieved, mapping);
  });
});
