import { cva } from 'class-variance-authority';

const dropdownEndStyles = cva(
  'dd-end ms-auto inline-flex items-center [&_svg]:size-4 [.dd-detail+&]:ms-2',
);

export { dropdownEndStyles };
