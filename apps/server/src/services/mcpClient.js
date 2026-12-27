const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StreamableHTTPClientTransport } = require('@modelcontextprotocol/sdk/client/streamableHttp.js');

async function createMcpClient(token) {
  const endpoint = new URL(process.env.MCP_SERVER_URL || 'http://localhost:3002/mcp');
  const client = new Client({ name: 'twiggy-genie-agent', version: '1.0.0' });
  const transport = new StreamableHTTPClientTransport(endpoint, {
    requestInit: {
      headers: { Authorization: `Bearer ${token}` },
    },
  });

  await client.connect(transport);
  return client;
}

function toGroqSchema(schema) {
  const supportedTypes = new Set(['object', 'string', 'number', 'integer', 'boolean', 'array']);
  if (!schema || !supportedTypes.has(schema.type)) {
    throw new Error(`Unsupported MCP input schema type: ${schema?.type}`);
  }

  const result = { type: schema.type };
  if (schema.description) result.description = schema.description;
  if (schema.enum) result.enum = schema.enum;
  if (schema.type === 'object') {
    result.properties = Object.fromEntries(
      Object.entries(schema.properties || {}).map(([key, value]) => [key, toGroqSchema(value)])
    );
    if (schema.required?.length) result.required = schema.required;
  }
  if (schema.type === 'array' && schema.items) result.items = toGroqSchema(schema.items);
  return result;
}

function toGroqTools(mcpTools) {
  const requiredNames = [
    'search_restaurants',
    'get_menu',
    'add_to_cart',
    'remove_from_cart',
    'view_cart',
    'preview_order',
    'place_order',
    'track_order',
    'cancel_order',
  ];
  const byName = new Map(mcpTools.map(tool => [tool.name, tool]));
  const missing = requiredNames.filter(name => !byName.has(name));
  if (missing.length) throw new Error(`MCP server is missing required tools: ${missing.join(', ')}`);

  return requiredNames.map(name => {
    const tool = byName.get(name);
    return {
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: toGroqSchema(tool.inputSchema),
      },
    };
  });
}

module.exports = { createMcpClient, toGroqTools };
