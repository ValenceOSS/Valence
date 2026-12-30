import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const READS_A_NAME =
  /^(?:(?:get|query|find)(?:All)?By(?:Role|Text|LabelText|AltText|Title|PlaceholderText|DisplayValue|HintText|TestId)|toHave(?:TextContent|AccessibleName|AccessibleDescription|AccessibleErrorMessage|DisplayValue))$/u;

/**
 * Reads the name a call is made by, whether or not it is called on something.
 *
 * @param callee - What is being called.
 * @returns The function's or method's name, or nothing where it has none.
 */
const nameOf = (callee: ESTree.Expression | ESTree.Super): string | null => {
  if (callee.type === "Identifier") {
    return callee.name;
  }

  return callee.type === "MemberExpression" && callee.property.type === "Identifier"
    ? callee.property.name
    : null;
};

/**
 * Whether an expression is a pattern that must match from the start: a regex literal, or a `RegExp`
 * built from text, that opens with `^`.
 *
 * @param node - The expression.
 * @returns Whether it is anchored to the start.
 */
const isAnchored = (node: ESTree.Node): boolean => {
  if (node.type === "Literal") {
    return "regex" in node && node.regex.pattern.startsWith("^");
  }

  if (
    (node.type !== "NewExpression" && node.type !== "CallExpression") ||
    nameOf(node.callee) !== "RegExp"
  ) {
    return false;
  }

  const [pattern] = node.arguments;

  if (pattern?.type === "TemplateLiteral") {
    return pattern.quasis[0]?.value.raw.startsWith("^") ?? false;
  }

  return (
    pattern?.type === "Literal" &&
    typeof pattern.value === "string" &&
    pattern.value.startsWith("^")
  );
};

const noAnchoredNames = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "A test names what it looks for in full, so it says what a screen reader says rather than only how that begins.",
    },
    messages: {
      anchored:
        "Match the whole name or text as a string, not how it begins. Where part of it changes from run to run, use a pattern without ^ — see code standards section 12.",
    },
    schema: [],
  },
  create: (context) => {
    const anchoredConstants = new Set<string>();
    const lookedUp: ESTree.Node[] = [];

    return {
      VariableDeclarator: (node) => {
        if (node.id.type === "Identifier" && node.init !== null && isAnchored(node.init)) {
          anchoredConstants.add(node.id.name);
        }
      },
      CallExpression: (node) => {
        if (!READS_A_NAME.test(nameOf(node.callee) ?? "")) {
          return;
        }

        for (const argument of node.arguments) {
          if (argument.type === "ObjectExpression") {
            lookedUp.push(
              ...argument.properties.flatMap((property) =>
                property.type === "Property" ? [property.value] : [],
              ),
            );
          } else {
            lookedUp.push(argument);
          }
        }
      },
      "Program:exit": () => {
        for (const node of lookedUp) {
          if (
            isAnchored(node) ||
            (node.type === "Identifier" && anchoredConstants.has(node.name))
          ) {
            context.report({ node, messageId: "anchored" });
          }
        }
      },
    };
  },
});

export { noAnchoredNames };
