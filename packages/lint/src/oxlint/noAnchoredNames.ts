import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const READS_A_NAME =
  /^(?:(?:get|query|find)(?:All)?By(?:Role|Text|LabelText|AltText|Title|PlaceholderText|DisplayValue|HintText|TestId)|toHave(?:TextContent|AccessibleName|AccessibleDescription|AccessibleErrorMessage|DisplayValue))$/u;

const COMPARES_TEXT = /^(?:toMatch|stringMatching)$/u;

const CHARACTER_CLASS = /\[(?:\\.|[^\]\\])*\]/gu;

const READS_AS_WORDS = /^\^\(?[\p{L}\d](?!\S*\\\().*?[\p{L}\d][,.:]? /u;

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
 * Whether a pattern anchored to the start is for words a person reads, rather than an id, an
 * address or a style: it opens with a letter or digit and has a word followed by a space.
 *
 * @param node - The pattern.
 * @returns Whether it matches a sentence or a label.
 */
const isWords = (node: ESTree.Node): boolean =>
  node.type === "Literal" &&
  "regex" in node &&
  READS_AS_WORDS.test(node.regex.pattern.replace(CHARACTER_CLASS, ""));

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
    const anchoredHelpers = new Set<string>();
    const helpers = new Set<string>();
    const lookedUp: ESTree.Node[] = [];
    const handedOver: { helper: string; node: ESTree.Node }[] = [];

    const isAnchoredHere = (node: ESTree.Node): boolean =>
      isAnchored(node) ||
      (node.type === "Identifier" && anchoredConstants.has(node.name)) ||
      (node.type === "CallExpression" && anchoredHelpers.has(nameOf(node.callee) ?? ""));

    return {
      FunctionDeclaration: (node) => {
        if (node.id !== null) {
          helpers.add(node.id.name);
        }
      },
      VariableDeclarator: (node) => {
        if (node.id.type !== "Identifier" || node.init === null) {
          return;
        }

        if (isAnchored(node.init)) {
          anchoredConstants.add(node.id.name);
        }

        if (
          node.init.type === "ArrowFunctionExpression" ||
          node.init.type === "FunctionExpression"
        ) {
          helpers.add(node.id.name);

          if (node.init.body !== null && isAnchored(node.init.body)) {
            anchoredHelpers.add(node.id.name);
          }
        }
      },
      CallExpression: (node) => {
        const name = nameOf(node.callee) ?? "";
        const given = node.arguments.flatMap<ESTree.Node>((argument) =>
          argument.type === "ObjectExpression"
            ? argument.properties.flatMap((property) =>
                property.type === "Property" ? [property.value] : [],
              )
            : [argument],
        );

        if (READS_A_NAME.test(name)) {
          lookedUp.push(...given);
        } else if (COMPARES_TEXT.test(name)) {
          lookedUp.push(...given.filter(isWords));
        } else if (node.callee.type === "Identifier") {
          handedOver.push(...given.map((one) => ({ helper: name, node: one })));
        }
      },
      "Program:exit": () => {
        const passedToAHelper = handedOver.flatMap(({ helper, node }) =>
          helpers.has(helper) ? [node] : [],
        );

        for (const node of [...lookedUp, ...passedToAHelper].filter(isAnchoredHere)) {
          context.report({ node, messageId: "anchored" });
        }
      },
    };
  },
});

export { noAnchoredNames };
