import { cva } from 'class-variance-authority';

const listTitleStyles = cva(
  "m-0 text-[14px] leading-5 font-medium group-data-marked/row:after:ms-2 group-data-marked/row:after:inline-block group-data-marked/row:after:size-1.5 group-data-marked/row:after:rounded-[50%] group-data-marked/row:after:bg-attention group-data-marked/row:after:align-[2px] group-data-marked/row:after:[corner-shape:round] group-data-marked/row:after:content-['']",
);

export { listTitleStyles };
