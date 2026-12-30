import { FolderOpen, Image } from '@keyline-icons/react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { FileInput } from '@ValenceLabs/core/components/FileInput/FileInput';
import { Form } from '@ValenceLabs/core/components/Form/Form';
import { FormActions } from '@ValenceLabs/core/components/Form/components/FormActions/FormActions';
import { InputGroup } from '@ValenceLabs/core/components/InputGroup/InputGroup';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Row } from '@ValenceLabsSite/lab/Row';
import { Section } from '@ValenceLabsSite/lab/Section';

const useFakeUpload = () => {
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);
  const stop = () => {
    window.clearInterval(timer.current);
    setProgress(undefined);
  };
  const start = () => {
    window.clearInterval(timer.current);
    setProgress(0);
    timer.current = window.setInterval(
      () =>
        setProgress((p) => {
          const next = (p ?? 0) + 0.04 + Math.random() * 0.08;
          if (next < 1) return next;
          window.clearInterval(timer.current);
          window.setTimeout(() => setProgress(undefined), 500);
          return 1;
        }),
      220,
    );
  };
  useEffect(() => () => window.clearInterval(timer.current), []);
  return { progress, start, stop };
};

const PerFile = () => {
  const [done, setDone] = useState<Record<string, number>>({});
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearInterval(t)), []);
  const key = (f: File) => `${f.name}-${f.size}`;
  const begin = (files: File[]) => {
    files
      .filter((f) => done[key(f)] === undefined)
      .forEach((f, i) => {
        const k = key(f);
        setDone((d) => ({ ...d, [k]: 0 }));
        const t = window.setInterval(
          () =>
            setDone((d) => {
              const next = Math.min(1, (d[k] ?? 0) + 0.03 + Math.random() * (0.05 + i * 0.01));
              if (next >= 1) window.clearInterval(t);
              return { ...d, [k]: next };
            }),
          200,
        );
        timers.current.push(t);
      });
  };
  return (
    <FileInput look="drop" multiple progressOf={(f) => done[key(f)]} onFilesChange={begin}>
      <b>Drop files to upload</b> or press to choose. Each one uploads on its own.
    </FileInput>
  );
};
PerFile.displayName = 'PerFile';

const Uploading = () => {
  const btn = useFakeUpload();
  const field = useFakeUpload();
  const drop = useFakeUpload();
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Demo title="Button" wide>
        <Row>
          <FileInput variant="primary" progress={btn.progress} onFilesChange={btn.start}>
            Upload artwork
          </FileInput>
          <FileInput
            loading={busy}
            onFilesChange={() => {
              setBusy(true);
              window.setTimeout(() => setBusy(false), 1800);
            }}
          >
            Import playlist
          </FileInput>
        </Row>
      </Demo>
      <Demo title="Field, with cancel">
        <Field label="Video" description="Choose a file to watch it upload.">
          <FileInput
            look="field"
            accept="video/*,image/*,.srt"
            progress={field.progress}
            onCancel={field.stop}
            onFilesChange={(f) => {
              if (f.length > 0) field.start();
            }}
          />
        </Field>
      </Demo>
      <Demo title="Drop area, all at once" wide>
        <div className="in-stack fi-wide">
          <FileInput
            look="drop"
            multiple
            progress={drop.progress}
            onFilesChange={(f) => {
              if (f.length > 0) drop.start();
            }}
          >
            <b>Drop a backup</b> or press to choose one.
          </FileInput>
        </div>
      </Demo>
      <Demo title="Drop area, file by file" wide>
        <div className="in-stack fi-wide">
          <PerFile />
        </div>
      </Demo>
    </>
  );
};
Uploading.displayName = 'Uploading';

const FileInputPage = () => {
  const [busy, setBusy] = useState(false);
  const [rejected, setRejected] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  return (
    <>
      <Section
        title="As a button"
        note="look='button' (the default) is painted exactly as Button is, with every variant, size and shape, the bounce and the spinner, so a file is chosen from the same control as any other action. It's a real file input underneath, so the browser's own chooser, accept lists and folders all work, and files can be dropped on it too. Once a file is chosen it stays drawn as pressed."
      >
        <Demo title="Variants" wide>
          <Row>
            <FileInput accept="image/*" icon={Image}>
              Upload artwork
            </FileInput>
            <FileInput variant="primary" multiple>
              Add files
            </FileInput>
            <FileInput variant="outline" folder icon={FolderOpen}>
              Choose folder
            </FileInput>
            <FileInput variant="ghost" aria-label="Attach a file" />
          </Row>
        </Demo>
        <Demo title="Loading">
          <Row>
            <FileInput
              loading={busy}
              onFilesChange={() => {
                setBusy(true);
                window.setTimeout(() => setBusy(false), 1500);
              }}
            >
              Import playlist
            </FileInput>
            <FileInput disabled>Disabled</FileInput>
          </Row>
        </Demo>
      </Section>
      <Section
        title="As a field"
        note="look='field' is an Input box that shows what was chosen and its size, with Browse at the end and × to clear. Inside a Field it's labelled and described like any control, and it fits in an InputGroup."
      >
        <Demo title="Tile">
          <FileInput
            look="tile"
            aria-label="Upload image"
            accept="image/*"
            icon={Image}
            className="w-40"
          >
            Upload image
          </FileInput>
        </Demo>

        <Demo title="One file">
          <Field label="Subtitle file" description=".srt or .vtt">
            <FileInput look="field" accept=".srt,.vtt" placeholder="No subtitle chosen" />
          </Field>
        </Demo>
        <Demo title="Joined to an action">
          <Field label="Playlist">
            <InputGroup>
              <FileInput look="field" accept=".m3u,.m3u8" placeholder="Choose an .m3u file" />
              <Button variant="primary">Import</Button>
            </InputGroup>
          </Field>
        </Demo>
      </Section>
      <Section
        title="As a drop area"
        note="look='drop' is a large area to drop files or whole folders on, or press to choose. It lifts and turns blue while something is dragged over it. What's chosen is listed underneath, each with its size and a remove button. Files that don't match accept are turned away and reported through onReject."
      >
        <Demo title="Several files" wide>
          <div className="in-stack fi-wide">
            <FileInput
              look="drop"
              multiple
              accept=".srt,.vtt,.ass"
              onReject={(f) =>
                setRejected(
                  `${f.map((x) => x.name).join(', ')} ${f.length === 1 ? "isn't a" : "aren't"} subtitle file${f.length === 1 ? '' : 's'}.`,
                )
              }
              onFilesChange={() => setRejected(null)}
            >
              <b>Drop subtitle files here</b> or press to choose. .srt, .vtt and .ass.
            </FileInput>
            {rejected === null ? null : <p className="fi-reject">{rejected}</p>}
          </div>
        </Demo>
        <Demo title="A whole folder" wide>
          <div className="in-stack fi-wide">
            <FileInput look="drop" folder icon={FolderOpen}>
              <b>Drop a music folder</b> or press to choose one. Everything inside is added, keeping
              its folders.
            </FileInput>
          </div>
        </Demo>
      </Section>
      <Section
        title="Uploading"
        note="loading is a spinner for when how far along isn't known; progress (0 to 1) fills a bar and shows the percentage. The button keeps its label and fills along its foot; the field swaps the size for the percentage, Browse spins, and × becomes Cancel when onCancel is given; the drop area spins and says how far along it is. progressOf gives each listed file its own bar, and a finished file gets a green check. Choose any file to see these run."
      >
        <Uploading />
      </Section>
      <Section
        title="In a form"
        note="With a name and required, Form refuses to submit until a file is chosen, and the box turns red."
      >
        <Demo title="Required">
          <Form onFormSubmit={() => setSent('Uploaded.')}>
            <Field
              name="poster"
              label="Poster"
              messages={{ valueMissing: 'Choose a poster image.' }}
            >
              <FileInput
                look="field"
                name="poster"
                required
                accept="image/*"
                icon={Image}
                placeholder="No image chosen"
              />
            </Field>
            <FormActions>
              <Button type="submit">Upload</Button>
            </FormActions>
            {sent === null ? null : <p className="muted">{sent}</p>}
          </Form>
        </Demo>
      </Section>
    </>
  );
};
FileInputPage.displayName = 'FileInputPage';

export { FileInputPage };
