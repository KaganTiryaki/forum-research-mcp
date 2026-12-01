import assert from "node:assert/strict";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { ResearchCache } from "../src/cache.js";
import { createForumResearchServer } from "../src/server.js";

test("MCP surface exposes only the four read-only research tools", async () => {
  const module = await import("../src/server.js").catch(() => ({}));
  const toolNames = (module as { toolNames?: string[] }).toolNames ?? [];

  assert.deepEqual(toolNames, ["forum_research", "forum_search", "thread_read", "forum_sources"]);
});

test("research can suggest wider discovery without claiming the host has a browser", async () => {
  const cache = new ResearchCache(":memory:");
  const server = createForumResearchServer({ cache });
  const client = new Client({ name: "forum-test", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  try {
    await server.connect(serverTransport);
    await client.connect(clientTransport);
    const result = await client.callTool({
      name: "forum_research",
      arguments: { query: "gemi bakım", sources: ["not-a-source"] },
    });
    assert.equal(result.isError, undefined);
    assert.equal(result.structuredContent?.browser_expansion_suggested, true);
    assert.equal(Object.hasOwn(result.structuredContent ?? {}, "browser_discovery_available"), false);
  } finally {
    await client.close();
    await server.close();
    cache.close();
  }
});
