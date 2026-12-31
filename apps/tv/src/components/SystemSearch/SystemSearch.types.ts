import type { ReactNode } from "react";
type UpTarget = number | null;

type ChosenSearch = {
  words: string;
  at: number;
};

type SystemSearchProps = {
  chosen?: ChosenSearch | null;
  onSubmit?: () => void;
  placeholder: string;
  onChangeText: (text: string) => void;
  onResultsLayout: (size: { width: number; height: number }) => void;
  upTo: UpTarget;
  children: ReactNode;
};

type NativeSearchProps = {
  chosen: ChosenSearch | null;
  placeholder: string;
  onChangeText: (event: { nativeEvent: object }) => void;
  onResultsLayout: (event: { nativeEvent: object }) => void;
  upTo: UpTarget;
  style: { flex: number };
  children: ReactNode;
};

export type { ChosenSearch, NativeSearchProps, SystemSearchProps, UpTarget };
