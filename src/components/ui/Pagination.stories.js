import { useState } from 'react';
import { fn } from 'storybook/test';
import { Pagination } from './index';

/** Pagination of the lists. Previous/Next are disabled on the first and last pages. */
const meta = {
  title: 'Design system/Layout/Pagination',
  component: Pagination,
  parameters: { layout: 'padded' },
  args: {
    page: 1,
    pageSize: 10,
    total: 42,
    onChange: fn(),
  },
};
export default meta;

export const FirstPage = {};

export const MiddlePage = { args: { page: 3 } };

export const LastPage = { args: { page: 5 } };

export const SingleResult = { args: { total: 1 } };

/** With no results there is still "Page 1 of 1" and both buttons are disabled. */
export const Empty = { args: { total: 0 } };

/** Working example: the buttons change the page. */
export const Interactive = {
  render: function InteractivePagination(args) {
    const [page, setPage] = useState(1);
    return (
      <Pagination
        {...args}
        page={page}
        onChange={(next) => {
          setPage(next);
          args.onChange(next);
        }}
      />
    );
  },
};

export const InteractiveDark = {
  ...Interactive,
  globals: { theme: 'dark' },
};
