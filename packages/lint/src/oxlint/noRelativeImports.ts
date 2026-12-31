import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const RELATIVE = /^\.\.?(?:\/|$)/u;

const TAKES_A_MODULE =
  /^(?:(?:vi|jest)\.(?:mock|doMock|unmock|doUnmock|importActual|importMock|requireActual|requireMock)|require(?:\.resolve)?|tsImport)$/u;

/**
 * Reads the name a call is made by, with the object it is called on where it has one.
 *
 * @param callee - What is being called.
 * @returns The name, such as `vi.mock`, or nothing where it has none.
 */
const nameOf = (callee: ESTree.Expression | ESTree.Super): string => {
  if (callee.type === "Identifier") {
    return callee.name;
  }

  return callee.type === "MemberExpression" &&
    callee.object.type === "Identifier" &&
    callee.property.type === "Identifier"
    ? `${callee.object.name}.${callee.property.name}`
    : "";
};

const noRelativeImports = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Every module is named by its alias, so a specifier reads the same from any file and survives the file moving.",
    },
    messages: {
      relative:
        "Relative imports are banned. Name the module by its @Valence alias from tsconfig.paths.json — see code standards section 3.",
    },
    schema: [],
  },
  create: (context) => {
    const check = (node: ESTree.Node | null | undefined): void => {
      if (node?.type === "Literal" && typeof node.value === "string" && RELATIVE.test(node.value)) {
        context.report({ node, messageId: "relative" });
      }
    };

    return {
      ImportDeclaration: (node) => {
        check(node.source);
      },
      ExportNamedDeclaration: (node) => {
        check(node.source);
      },
      ExportAllDeclaration: (node) => {
        check(node.source);
      },
      ImportExpression: (node) => {
        check(node.source);
      },
      TSImportType: (node) => {
        check(node.source);
      },
      CallExpression: (node) => {
        if (TAKES_A_MODULE.test(nameOf(node.callee))) {
          check(node.arguments[0]);
        }
      },
    };
  },
});

export { noRelativeImports };
