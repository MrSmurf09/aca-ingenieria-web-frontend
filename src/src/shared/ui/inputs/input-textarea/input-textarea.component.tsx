// Libraries
import { Input } from 'antd';

// Types
import type { TextAreaProps } from 'antd/es/input';

// Multi-line text. Same look as the single-line input; the size comes from `rows`, never an inline style.
export const InputTextAreaComponent = ({ className, ...props }: TextAreaProps) => (
  <Input.TextArea {...props} className={['input-main', className].filter(Boolean).join(' ')} />
);
