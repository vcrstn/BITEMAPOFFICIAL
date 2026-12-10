import { forwardRef } from 'react';
import { BaseSelect, type BaseSelectOption, type BaseSelectProps } from './BaseSelect';

export type SelectOption = BaseSelectOption;
export type SelectProps = BaseSelectProps;

export const Select = forwardRef<HTMLButtonElement, SelectProps>((props, ref) => {
  return <BaseSelect ref={ref} {...props} />;
});

Select.displayName = 'Select';
