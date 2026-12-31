import { ArrowRight, ArrowUpRight } from "@keyline-icons/react-native";
import * as Keyline from "@keyline-icons/react-native/fill";
import { Linking, StyleSheet, View } from "react-native";
import { glyphFor } from "@ValenceSDK/surface/glyphFor";
import { AnAccountRow } from "@ValenceMobile/components/AnAccountRow/AnAccountRow";
import { ABlock } from "@ValenceMobile/components/APluginSurface/components/ABlock/ABlock";
import { ARowBlock } from "@ValenceMobile/components/APluginSurface/components/ARowBlock/ARowBlock";
import { Words } from "@ValenceMobile/components/Words/Words";
import type { ABlockProps } from "@ValenceMobile/components/APluginSurface/components/ABlock/ABlock.types";
import type { ACardedBlockProps } from "@ValenceMobile/components/APluginSurface/components/ACardedBlock/ACardedBlock.types";

const styles = StyleSheet.create({
  padded: { gap: 4, paddingHorizontal: 16, paddingVertical: 12 },
});

const NOTICE_TONES = {
  info: "plain",
  warning: "plain",
  danger: "danger",
  success: "accent",
} as const;

/**
 * One block of a plugin's page inside a card, drawn as the account's own pages are: a button or a
 * link as a row with its icon, words and a chevron, a row pressed as a whole with what it does said
 * at its end, a notice as its title over its words, a section or list inside a card as a quieter
 * heading over its blocks, and everything else as it always is, inset from the card's edge. While
 * a press is carried out only the button pressed spins, and every button waits for it.
 *
 * @param props - The block and what it may do, as a block outside a card takes them, and which
 *   action was pressed last.
 */
const ACardedBlock = (props: ACardedBlockProps) => {
  const { block, pluginId, onAct, isActing, pressed } = props;
  const inner = (child: ABlockProps["block"], at: number) => (
    <ACardedBlock key={at} {...props} block={child} />
  );

  switch (block.type) {
    case "heading":
      return (
        <View style={styles.padded}>
          <Words isStrong>{block.text}</Words>
        </View>
      );

    case "notice":
      return (
        <View style={styles.padded}>
          {block.title === undefined ? null : (
            <Words isStrong tone={NOTICE_TONES[block.tone]}>
              {block.title}
            </Words>
          )}
          <Words size="small" tone={block.title === undefined ? NOTICE_TONES[block.tone] : "muted"}>
            {block.text}
          </Words>
        </View>
      );

    case "row":
      return (
        <ARowBlock row={block} pluginId={pluginId} onAct={onAct} isActing={isActing} isCarded />
      );

    case "button":
      return (
        <AnAccountRow
          icon={block.icon === undefined ? ArrowRight : glyphFor(Keyline, block.icon)}
          says={block.label}
          isDestructive={block.tone === "danger"}
          isBusy={isActing && pressed === block.action}
          isDisabled={isActing}
          onPress={() => {
            onAct(block.action);
          }}
        />
      );

    case "link":
      return (
        <AnAccountRow
          icon={ArrowUpRight}
          says={block.label}
          onPress={() => {
            if (block.url.startsWith("https://")) {
              void Linking.openURL(block.url);
            }
          }}
        />
      );

    case "divider":
      return null;

    case "section":
      return (
        <>
          {block.title === undefined ? null : inner({ type: "heading", text: block.title }, -1)}
          {block.children.map(inner)}
        </>
      );

    case "list":
      return (
        <>
          {block.title === undefined ? null : inner({ type: "heading", text: block.title }, -1)}
          {block.rows.map(inner)}
        </>
      );

    case "text":
    case "toggle":
    case "textField":
    case "select":
    case "progress":
    case "image":
    case "media":
      return (
        <View style={styles.padded}>
          <ABlock {...props} />
        </View>
      );
  }
};

ACardedBlock.displayName = "ACardedBlock";

export { ACardedBlock };
