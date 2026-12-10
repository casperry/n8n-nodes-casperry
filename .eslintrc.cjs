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
    {
      files: ["**/*.node.ts"],
      rules: {
        ...configs.nodes.rules,
        // n8n's verification scanner (@n8n/scan-community-package, the
        // @n8n/community-nodes ruleset) REQUIRES NodeConnectionTypes.Main
        // and rejects the 'main' string literal these two older rules
        // autofix to. The scanner is authoritative — these are off.
        "n8n-nodes-base/node-class-description-inputs-wrong-regular-node": "off",
        "n8n-nodes-base/node-class-description-outputs-wrong": "off",
      },
    },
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
