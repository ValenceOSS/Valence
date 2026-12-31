import { basename } from "node:path";
import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const A_COMPONENT_FILE = /^([A-Z][A-Za-z0-9]*[a-z][A-Za-z0-9]*)\.tsx$/u;

/**
 * Reads the name a class gives itself with `static displayName = "…"`.
 *
 * @param node - The class member.
 * @returns The name, or nothing where the member is something else.
 */
const staticNameOf = (node: ESTree.PropertyDefinition): string | null =>
  node.static &&
  node.key.type === "Identifier" &&
  node.key.name === "displayName" &&
  node.value?.type === "Literal" &&
  typeof node.value.value === "string"
    ? node.value.value
    : null;

const displayName = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Every component names itself for React's developer tools, so no test has to check it.",
    },
    messages: {
      missing: 'Set {{ name }}.displayName = "{{ name }}", so developer tools can name it.',
    },
    schema: [],
  },
  create: (context) => {
    const name = A_COMPONENT_FILE.exec(basename(context.filename))?.[1];

    if (name === undefined) {
      return {};
    }

    let isNamed = false;
    let exported: ESTree.Node | null = null;

    return {
      AssignmentExpression: (node) => {
        if (
          node.left.type === "MemberExpression" &&
          node.left.object.type === "Identifier" &&
          node.left.object.name === name &&
          node.left.property.type === "Identifier" &&
          node.left.property.name === "displayName" &&
          node.right.type === "Literal" &&
          node.right.value === name
        ) {
          isNamed = true;
        }
      },
      PropertyDefinition: (node) => {
        if (staticNameOf(node) === name) {
          isNamed = true;
        }
      },
      ExportSpecifier: (node) => {
        if (
          node.exportKind !== "type" &&
          node.exported.type === "Identifier" &&
          node.exported.name === name
        ) {
          exported = node;
        }
      },
      "Program:exit": () => {
        if (exported !== null && !isNamed) {
          context.report({ node: exported, messageId: "missing", data: { name } });
        }
      },
    };
  },
});

export { displayName };
