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

function toGeminiSchema(schema) {
  const { SchemaType } = require('@google/generative-ai');
  const types = {
    object: SchemaType.OBJECT,
    string: SchemaType.STRING,
    number: SchemaType.NUMBER,
    integer: SchemaType.INTEGER,
    boolean: SchemaType.BOOLEAN,
    array: SchemaType.ARRAY,
  };
  const type = types[schema.type];
  if (!type) throw new Error(`Unsupported MCP input schema type: ${schema.type}`);

  const result = { type };
  if (schema.description) result.description = schema.description;
  if (schema.enum) result.enum = schema.enum;
  if (schema.type === 'object') {
    result.properties = Object.fromEntries(
      Object.entries(schema.properties || {}).map(([key, value]) => [key, toGeminiSchema(value)])
    );
    if (schema.required?.length) result.required = schema.required;
  }
  if (schema.type === 'array' && schema.items) result.items = toGeminiSchema(schema.items);
  return result;
}

function toGeminiTools(mcpTools) {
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

  return [{
    functionDeclarations: requiredNames.map(name => {
      const tool = byName.get(name);
      return {
        name: tool.name,
        description: tool.description,
        parameters: toGeminiSchema(tool.inputSchema),
      };
    }),
  }];
}

module.exports = { createMcpClient, toGeminiTools };
