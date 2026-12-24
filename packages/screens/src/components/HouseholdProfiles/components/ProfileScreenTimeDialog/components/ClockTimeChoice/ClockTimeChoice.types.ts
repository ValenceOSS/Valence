type ClockTimeChoiceProps = {
  label: string;
  value: number;
  onChange: (minuteOfDay: number) => void;
  error?: string | undefined;
};

export type { ClockTimeChoiceProps };
