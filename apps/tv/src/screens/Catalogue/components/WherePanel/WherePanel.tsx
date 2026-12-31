import { ChoicePanel } from "@ValenceTv/components/ChoicePanel/ChoicePanel";
import { useMenuToClose } from "@ValenceTv/navigation/useMenuToClose";
import type { WherePanelProps } from "@ValenceTv/screens/Catalogue/components/WherePanel/WherePanel.types";
import { t } from "@ValenceI18n/t";

/**
 * Which server's titles a wall of films or programmes shows — everywhere, only this server's own,
 * or only one linked server's — in the panel down the right. Choosing puts it away, as Menu does.
 *
 * @param options - The choices.
 * @param chosen - The one chosen now.
 * @param onChoose - Told the one chosen.
 * @param onClose - Told to put the panel away.
 */
const WherePanel = ({ options, chosen, onChoose, onClose }: WherePanelProps) => {
  useMenuToClose(onClose);

  return (
    <ChoicePanel
      onClose={onClose}
      title={t("common.where")}
      choices={options.map((option) => ({
        id: option.id,
        label: option.label,
        isCurrent: option.id === chosen,
      }))}
      onChoose={(id) => {
        onChoose(id);
        onClose();
      }}
    />
  );
};

WherePanel.displayName = "WherePanel";

export { WherePanel };
