import { Alert } from "@ValenceLabs/core/components/Alert/Alert";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Separator } from "@ValenceLabs/core/components/Separator/Separator";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { cn } from "@ValenceLabs/core/functions/cn";
import { pluginImageUrl } from "@ValenceClient/plugins/pluginImageUrl";
import { glyphFor } from "@ValenceSDK/surface/glyphFor";
import { PLUGIN_ICONS } from "@ValenceScreens/components/PluginSurface/PLUGIN_ICONS";
import { PluginMedia } from "@ValenceScreens/components/PluginSurface/components/PluginMedia/PluginMedia";
import { PluginBlockList } from "@ValenceScreens/components/PluginSurface/components/PluginBlockList/PluginBlockList";
import { PluginRow } from "@ValenceScreens/components/PluginSurface/components/PluginRow/PluginRow";
import type { PluginBlockProps } from "@ValenceScreens/components/PluginSurface/components/PluginBlock/PluginBlock.types";
import { t } from "@ValenceI18n/t";

const TEXT_TONES = {
  default: "text-text",
  muted: "text-muted",
  danger: "text-error",
  success: "text-success",
} as const;

const NOTICE_TONES = {
  info: "info",
  success: "success",
  warning: "warning",
  danger: "error",
} as const;

const BUTTON_TONES = {
  primary: "primary",
  secondary: "secondary",
  danger: "error",
} as const;

/**
 * One building block of a plugin's page, drawn with labs components. Everything a plugin sends is
 * shown as text; nothing is read as markup, a link only ever opens an HTTPS address in a new tab,
 * and a picture only ever comes from this server. A switch the plugin gave an action acts as it
 * flips; any other waits to be sent with a press.
 *
 * @param pluginId - The plugin that drew it.
 * @param block - The block.
 * @param fields - What somebody has filled in so far.
 * @param onField - Told a field changed.
 * @param onAct - Told something was pressed.
 * @param onFlip - Told a switch that acts as it flips was flipped.
 * @param isActing - Whether the plugin is still answering the last press.
 */
const PluginBlock = ({
  pluginId,
  block,
  fields,
  onField,
  onAct,
  onFlip,
  isActing,
}: PluginBlockProps) => {
  switch (block.type) {
    case "heading":
      return <h3 className="text-base font-semibold tracking-tight text-text">{block.text}</h3>;
    case "text":
      return (
        <p
          className={cn(
            "text-sm leading-relaxed whitespace-pre-line",
            TEXT_TONES[block.tone ?? "default"],
          )}
        >
          {block.text}
        </p>
      );
    case "notice":
      return (
        <Alert title={block.title ?? block.text} tone={NOTICE_TONES[block.tone]}>
          {block.title === undefined ? undefined : block.text}
        </Alert>
      );
    case "row":
      return <PluginRow pluginId={pluginId} row={block} onAct={onAct} isActing={isActing} />;
    case "button":
      return (
        <Button
          variant={BUTTON_TONES[block.tone ?? "secondary"]}
          shape="pill"
          disabled={isActing}
          className="self-start"
          {...(block.icon === undefined ? {} : { icon: glyphFor(PLUGIN_ICONS, block.icon) })}
          onClick={() => {
            onAct(block.action);
          }}
        >
          {block.label}
        </Button>
      );
    case "toggle":
      return (
        <ListRow
          title={block.label}
          {...(block.help === undefined ? {} : { description: block.help })}
        >
          <Switch
            label={block.label}
            hideLabel
            checked={fields[block.field] === true}
            disabled={isActing && block.action !== undefined}
            onCheckedChange={(isOn) => {
              if (block.action === undefined) {
                onField(block.field, isOn);
              } else {
                onFlip(block.field, isOn, block.action);
              }
            }}
          />
        </ListRow>
      );
    case "textField": {
      const value = fields[block.field];

      return (
        <Field label={block.label}>
          <Input
            type={block.isSecret === true ? "password" : "text"}
            value={typeof value === "string" ? value : ""}
            autoComplete={block.isSecret === true ? "new-password" : "off"}
            {...(block.placeholder === undefined ? {} : { placeholder: block.placeholder })}
            onValueChange={(next) => {
              onField(block.field, next);
            }}
          />
        </Field>
      );
    }
    case "select": {
      const value = fields[block.field];

      return (
        <Field label={block.label}>
          <Select
            value={typeof value === "string" && value !== "" ? value : null}
            placeholder={block.label}
            onValueChange={(next) => {
              if (next !== null) {
                onField(block.field, next);
              }
            }}
          >
            {block.options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </Select>
        </Field>
      );
    }
    case "progress":
      return (
        <Progress
          label={block.label ?? t("common.progress")}
          showLabel={block.label !== undefined}
          showValue
          value={Math.round(block.value * 100)}
          max={100}
        />
      );
    case "image":
      return (
        <img
          src={pluginImageUrl(pluginId, block.image)}
          alt={block.alt}
          loading="lazy"
          className="max-h-72 w-auto self-start rounded-[calc(24px*var(--round))] object-contain"
        />
      );
    case "link":
      return (
        <Link
          href={block.url}
          newTabText={t("common.opensInANewTab")}
          className="self-start text-sm"
        >
          {block.label}
        </Link>
      );
    case "media":
      return <PluginMedia mediaId={block.mediaId} />;
    case "divider":
      return <Separator />;
    case "section":
      return (
        <section className="flex flex-col gap-3">
          {block.title === undefined ? null : (
            <h4 className="text-xs font-semibold text-muted">{block.title}</h4>
          )}

          <PluginBlockList
            pluginId={pluginId}
            blocks={block.children}
            fields={fields}
            onField={onField}
            onAct={onAct}
            onFlip={onFlip}
            isActing={isActing}
          />
        </section>
      );
    case "list":
      return (
        <section className="flex flex-col gap-1">
          {block.title === undefined ? null : (
            <h4 className="text-xs font-semibold text-muted">{block.title}</h4>
          )}

          <List>
            {block.rows.map((row, at) => (
              <PluginRow
                key={`${row.label}-${at.toString()}`}
                pluginId={pluginId}
                row={row}
                onAct={onAct}
                isActing={isActing}
              />
            ))}
          </List>
        </section>
      );
  }
};

PluginBlock.displayName = "PluginBlock";

export { PluginBlock };
