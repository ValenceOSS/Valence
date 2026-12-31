import { useZodForm } from "@ValenceClient/forms/useZodForm";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { DAY_NAMES } from "@ValenceClient/admin/describeTrigger";
import { AddTriggerFormSchema } from "@ValenceScreens/components/AdminArea/components/AddTriggerDialog/AddTriggerFormSchema";
import { INTERVAL_UNITS } from "@ValenceScreens/components/AdminArea/components/AddTriggerDialog/INTERVAL_UNITS";
import { TRIGGER_TYPES } from "@ValenceScreens/components/AdminArea/components/AddTriggerDialog/TRIGGER_TYPES";
import type { AddTriggerDialogProps } from "@ValenceScreens/components/AdminArea/components/AddTriggerDialog/AddTriggerDialog.types";
import { t } from "@ValenceI18n/t";

const DAYS = DAY_NAMES.map((name, index) => ({ id: index.toString(), label: name }));

/**
 * The error a field shows, spread onto it only where there is one.
 *
 * @param error - What is wrong with the field, if anything.
 * @returns The prop to spread.
 */
const errorOf = (error: string | undefined): { error?: string } =>
  error === undefined ? {} : { error };

/**
 * Adds one trigger to a job: pick what kind it is — daily, weekly, on an interval, or when the server
 * starts — and then answer only what that kind needs, rather than being shown every field a trigger
 * of any kind could have.
 *
 * @param isOpen - Whether the dialog is showing.
 * @param onAdd - Called with the trigger that was described.
 * @param onClose - Called when it is dismissed.
 * @param isSaving - Whether a trigger is being written, which holds the dialog open and inert.
 */
const AddTriggerDialog = ({ isOpen, onAdd, onClose, isSaving = false }: AddTriggerDialogProps) => {
  const form = useZodForm(
    AddTriggerFormSchema,
    { type: "daily", time: "03:00", dayOfWeek: "0", every: "6", unit: "hours" },
    (trigger) => {
      onAdd(trigger);

      return null;
    },
  );
  const { type, unit } = form.values;

  const { error: timeError, ...timeInput } = form.text("time");
  const { error: everyError, ...everyInput } = form.text("every");
  const time = { error: timeError, input: timeInput };
  const every = { error: everyError, input: everyInput };

  return (
    <Dialog
      label={t("common.addTrigger")}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader close closeLabel={t("common.close")}>
        <DialogTitle>{t("common.addTrigger")}</DialogTitle>
      </DialogHeader>

      <Form
        aria-label={t("common.addTrigger")}
        noValidate
        className="contents"
        onSubmit={form.submit}
      >
        <DialogContent>
          <div className="flex flex-col gap-5">
            <Field label={t("screens.adminArea.addTriggerDialog.triggerType")}>
              <Select
                value={type}
                onValueChange={(id) => {
                  form.set("type", TRIGGER_TYPES.find((one) => one.id === id)?.id ?? "daily");
                }}
              >
                {TRIGGER_TYPES.map((one) => (
                  <SelectItem key={one.id} value={one.id}>
                    {one.label}
                  </SelectItem>
                ))}
              </Select>
            </Field>

            {type === "weekly" ? (
              <Field label={t("screens.adminArea.addTriggerDialog.day")}>
                <Select
                  value={form.values.dayOfWeek}
                  onValueChange={(id) => {
                    if (id !== null) {
                      form.set("dayOfWeek", id);
                    }
                  }}
                >
                  {DAYS.map((one) => (
                    <SelectItem key={one.id} value={one.id}>
                      {one.label}
                    </SelectItem>
                  ))}
                </Select>
              </Field>
            ) : null}

            {type === "daily" || type === "weekly" ? (
              <Field label={t("common.time")} {...errorOf(time.error)}>
                <Input type="time" {...time.input} />
              </Field>
            ) : null}

            {type === "interval" ? (
              <div className="grid grid-cols-2 items-start gap-3">
                <Field
                  label={t("screens.adminArea.addTriggerDialog.every")}
                  {...errorOf(every.error)}
                >
                  <Input
                    type="number"
                    min={1}
                    max={unit === "minutes" ? 59 : 23}
                    {...every.input}
                  />
                </Field>

                <Field label={t("screens.adminArea.addTriggerDialog.unit")}>
                  <Select
                    value={unit}
                    onValueChange={(id) => {
                      form.set("unit", INTERVAL_UNITS.find((one) => one.id === id)?.id ?? "hours");
                    }}
                  >
                    {INTERVAL_UNITS.map((one) => (
                      <SelectItem key={one.id} value={one.id}>
                        {one.label}
                      </SelectItem>
                    ))}
                  </Select>
                </Field>
              </div>
            ) : null}

            {type === "startup" ? (
              <p className="font-body text-sm text-muted">
                {t("screens.adminArea.addTriggerDialog.runsOnceEveryTimeTheServer")}
              </p>
            ) : null}
          </div>
        </DialogContent>

        <DialogFooter
          dismiss={{ label: t("common.cancel"), onChoose: onClose, disabled: isSaving }}
          confirm={{
            label: t("common.add"),
            submit: true,
            disabled: isSaving,
            loading: isSaving,
          }}
        />
      </Form>
    </Dialog>
  );
};

AddTriggerDialog.displayName = "AddTriggerDialog";

export { AddTriggerDialog };
