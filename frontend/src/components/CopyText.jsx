import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Click-to-copy text.
 *
 * <CopyText value="a@b.com" underline />
 * <CopyText value="+91 99097 00000" />
 * <CopyText value={id}>Custom label shown instead of the value</CopyText>
 */
export default function CopyText({
  value,
  children,
  underline = false,
  iconPosition = 'left', // 'left' | 'right'
  className,
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: ignore */
    }
  };

  const Icon = copied ? Check : Copy;

  return (
    <button
      type="button"
      onClick={copy}
      title={copied ? 'Copied!' : 'Click to copy'}
      aria-label={copied ? 'Copied' : `Copy ${value}`}
      className={cn(
        'inline-flex cursor-pointer items-center gap-2 text-inherit transition-colors hover:text-foreground',
        iconPosition === 'right' && 'flex-row-reverse',
        className
      )}
    >
      <Icon
        className={cn(
          'h-3.5 w-3.5 shrink-0',
          copied ? 'text-green-500' : 'text-muted-foreground'
        )}
      />
      <span className={cn(underline && 'underline underline-offset-4')}>
        {children ?? value}
      </span>
    </button>
  );
}