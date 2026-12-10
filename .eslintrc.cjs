/**
 * n8n's community-node lint rules — the same checks n8n's automated
 * review runs on verification submissions. Must stay clean.
 */
const configs = require("eslint-plugin-n8n-nodes-base").configs;

module.exports = {
  root: true,
  parser: "@typescript-eslint/parser",
  parserOptions: { sourceType: "module" },
  plugins: ["n8n-nodes-base"],
  overrides: [
    { files: ["**/*.node.ts"], rules: configs.nodes.rules },
    {
      files: ["**/*.credentials.ts"],
      rules: {
        ...configs.credentials.rules,
        // Per the rule's own docs this one is "only applicable to nodes
        // in the main repository" — community credentials point
        // documentationUrl at a real HTTP URL instead (and the sibling
        // rule cred-class-field-documentation-url-not-http-url enforces
        // exactly that).
        "n8n-nodes-base/cred-class-field-documentation-url-miscased": "off",
      },
    },
    {
      files: ["package.json"],
      parser: "jsonc-eslint-parser",
      rules: configs.community.rules,
    },
  ],
};
