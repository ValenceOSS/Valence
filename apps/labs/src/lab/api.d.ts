declare module 'virtual:lab-api' {
  type Prop = {
    name: string;
    type: string;
    required: boolean;
    fallback: string;
    about: string;
    ours?: boolean | undefined;
  };
  type Attr = { name: string; about: string };
  type Base = { part: string; about: string; docs: string; props: Prop[]; data: Attr[] };
  type Part = { name: string; about: string; file: string; props: Prop[]; base: Base[] };
  const API: Readonly<Record<string, Part[]>>;
  export { API };
  export type { Attr, Base, Part, Prop };
}
