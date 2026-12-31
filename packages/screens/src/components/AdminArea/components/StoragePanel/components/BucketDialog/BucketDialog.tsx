import { useEffect, useState } from "react";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import { Section } from "@ValenceLabs/core/components/Section/Section";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { addBucket, changeBucket, testBucket } from "@ValenceClient/admin/fetchBuckets";
import { BUCKET_PROVIDERS } from "@ValenceContracts/schemas/Bucket";
import { TryItButton } from "@ValenceScreens/components/AdminArea/components/TryItButton/TryItButton";
import type { BucketChange } from "@ValenceContracts/schemas/Bucket";
import type { TryVerdict } from "@ValenceScreens/components/AdminArea/components/TryItButton/TryItButton.types";
import type { BucketDialogProps } from "@ValenceScreens/components/AdminArea/components/StoragePanel/components/BucketDialog/BucketDialog.types";
import { t } from "@ValenceI18n/t";

const PROVIDER_NAMES: Record<(typeof BUCKET_PROVIDERS)[number], string> = {
  AWS: t("screens.adminArea.bucketDialog.amazonS3"),
  Cloudflare: t("screens.adminArea.bucketDialog.cloudflareR2"),
  Minio: t("screens.adminArea.bucketDialog.minio"),
  Wasabi: t("screens.adminArea.bucketDialog.wasabi"),
  Other: t("screens.adminArea.bucketDialog.anotherS3CompatibleService"),
};

const PROVIDERS = BUCKET_PROVIDERS.map((id) => ({ id, label: PROVIDER_NAMES[id] }));

type Values = Omit<Required<BucketChange>, "secretAccessKey"> & { secretAccessKey: string };

const EMPTY: Values = {
  name: "",
  provider: "AWS",
  endpoint: "",
  region: "",
  bucket: "",
  prefix: "",
  accessKeyId: "",
  secretAccessKey: "",
};

/**
 * Adds an S3-compatible bucket for libraries to read from, or changes one: which service, where it
 * is, the bucket and the folder in it, and the key it is reached with, which can be tried before it
 * is saved. A secret is never shown back, and leaving it empty keeps the one saved.
 *
 * @param isOpen - Whether the dialog is showing.
 * @param bucket - The bucket being changed, or null to add one.
 * @param onClose - Called when it is dismissed.
 * @param onSaved - Called once it is saved.
 */
const BucketDialog = ({ isOpen, bucket, onClose, onSaved }: BucketDialogProps) => {
  const [values, setValues] = useState<Values>(EMPTY);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isTrying, setIsTrying] = useState(false);
  const [verdict, setVerdict] = useState<TryVerdict>(null);
  const [folders, setFolders] = useState<string[] | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setValues(bucket === null ? EMPTY : { ...bucket, secretAccessKey: "" });
    setProblem(null);
    setVerdict(null);
    setFolders(null);
  }, [isOpen, bucket]);

  const change = (patch: Partial<Values>) => {
    setValues((was) => ({ ...was, ...patch }));
    setVerdict(null);
  };

  const isComplete =
    values.name.trim() !== "" &&
    values.bucket.trim() !== "" &&
    values.accessKeyId.trim() !== "" &&
    (bucket !== null || values.secretAccessKey !== "");

  const tryIt = async () => {
    setIsTrying(true);
    setProblem(null);

    const tried = await testBucket(values, bucket?.id ?? null);

    setIsTrying(false);

    if (tried.kind === "reached") {
      setVerdict("working");
      setFolders(tried.folders);

      return;
    }

    setVerdict("failing");
    setFolders(null);
    setProblem(tried.reason);
  };

  const save = async () => {
    setIsSaving(true);

    const refused =
      bucket === null ? await addBucket(values) : await changeBucket(bucket.id, values);

    setIsSaving(false);

    if (refused !== null) {
      setProblem(refused.message);

      return;
    }

    onSaved();
    onClose();
  };

  const title =
    bucket === null
      ? t("screens.adminArea.bucketDialog.addABucket")
      : t("common.changeName", { name: bucket.name });

  return (
    <Dialog
      label={title}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>{title}</DialogTitle>
        <DialogSubtitle>{t("screens.adminArea.bucketDialog.itIsMountedAsAFolder")}</DialogSubtitle>
      </DialogHeader>

      <Form
        aria-label={title}
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        noValidate
        className="flex min-h-0 max-w-none flex-1 flex-col"
      >
        <DialogContent>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4">
              <Field label={t("common.name")}>
                <Input
                  value={values.name}
                  onValueChange={(name) => {
                    change({ name });
                  }}
                  placeholder={t("screens.adminArea.bucketDialog.filmsInTheCloud")}
                  required
                />
              </Field>

              <Field label={t("screens.adminArea.bucketDialog.service")}>
                <Select
                  value={values.provider}
                  onValueChange={(id) => {
                    if (id !== null) {
                      ((id) => {
                        const picked = PROVIDERS.find((one) => one.id === id);

                        if (picked !== undefined) {
                          change({ provider: picked.id });
                        }
                      })(id);
                    }
                  }}
                >
                  {PROVIDERS.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </Select>
              </Field>
            </div>

            <Section title={t("common.connection")}>
              <div className="flex flex-col gap-4">
                <Field
                  label={t("screens.adminArea.bucketDialog.endpoint")}
                  description={t("screens.adminArea.bucketDialog.leaveEmptyForAmazonS3")}
                >
                  <Input
                    type="url"
                    value={values.endpoint}
                    onValueChange={(endpoint) => {
                      change({ endpoint });
                    }}
                    placeholder="https://s3.eu-west-2.amazonaws.com"
                  />
                </Field>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={t("screens.adminArea.bucketDialog.bucket")}>
                    <Input
                      value={values.bucket}
                      onValueChange={(name) => {
                        change({ bucket: name });
                      }}
                      required
                    />
                  </Field>

                  <Field label={t("screens.adminArea.bucketDialog.region")}>
                    <Input
                      value={values.region}
                      onValueChange={(region) => {
                        change({ region });
                      }}
                      placeholder="eu-west-2"
                    />
                  </Field>
                </div>

                <Field
                  label={t("screens.adminArea.bucketDialog.folderInTheBucket")}
                  description={t("screens.adminArea.bucketDialog.leaveEmptyForTheWholeBucket")}
                >
                  <Input
                    value={values.prefix}
                    onValueChange={(prefix) => {
                      change({ prefix });
                    }}
                    placeholder={t("screens.adminArea.bucketDialog.media")}
                  />
                </Field>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={t("screens.adminArea.bucketDialog.accessKeyId")}>
                    <Input
                      value={values.accessKeyId}
                      onValueChange={(accessKeyId) => {
                        change({ accessKeyId });
                      }}
                      autoComplete="off"
                      required
                    />
                  </Field>

                  <Field
                    label={t("screens.adminArea.bucketDialog.secretAccessKey")}
                    {...(bucket === null
                      ? {}
                      : { description: t("screens.adminArea.indexerDialog.aKeyIsKeptTypeA") })}
                  >
                    <Input
                      type="password"
                      value={values.secretAccessKey}
                      onValueChange={(secretAccessKey) => {
                        change({ secretAccessKey });
                      }}
                      autoComplete="off"
                    />
                  </Field>
                </div>
              </div>
            </Section>

            {folders === null ? null : (
              <p role="status" className="text-sm text-muted">
                {folders.length === 0
                  ? t("screens.adminArea.bucketDialog.reachedItIsEmpty")
                  : t("screens.adminArea.bucketDialog.reachedItHoldsFolders", {
                      folders: folders.join(", "),
                    })}
              </p>
            )}
          </div>
        </DialogContent>

        <DialogFooter
          note={problem ?? undefined}
          dismiss={{ label: t("common.cancel"), onChoose: onClose }}
          confirm={{
            label: bucket === null ? t("common.add") : t("common.save"),
            submit: true,
            loading: isSaving,
            disabled: !isComplete || isTrying,
          }}
        >
          <TryItButton
            isTrying={isTrying}
            verdict={verdict}
            isDisabled={!isComplete}
            onTry={() => {
              void tryIt();
            }}
          />
        </DialogFooter>
      </Form>
    </Dialog>
  );
};

BucketDialog.displayName = "BucketDialog";

export { BucketDialog };
