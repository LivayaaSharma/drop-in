import type { ButtonHTMLAttributes, ReactNode } from 'react';

/*
  Button — the one button used across Drop-in.
  Variants map to the theme tokens (see src/index.css), so every button in the
  app looks related. No raw colors here on purpose.

  - primary:  olive fill, cream text  -> main action on a screen (Join, Save)
  - dark:     navy fill, cream text    -> strong / nav actions
  - quiet:    outline only             -> secondary action (Cancel, Edit)
  - danger:   outline in danger red    -> destructive (Leave line)

  size: 'md' (default) or 'sm'. full: stretch to the container width.
*/

type Variant = 'primary' | 'dark' | 'quiet' | 'accent' | 'danger';
type Size = 'sm' | 'md';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  full?: boolean;
  children: ReactNode;
};

const base =
  'inline-flex items-center justify-center gap-2 rounded-control font-medium ' +
  'transition-[transform,opacity,background-color] duration-150 ease-out ' +
  'active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-olive ' +
  'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100';

const variants: Record<Variant, string> = {
  primary: 'bg-olive text-cream hover:bg-olive-dark',
  dark: 'bg-navy text-cream hover:bg-navy-soft',
  quiet: 'border border-line-strong text-ink hover:bg-field',
  // accent: a light, clearly-clickable action. Olive outline + tint, no solid
  // fill, so it never looks like an already-selected state.
  accent: 'border border-olive bg-field text-olive-dark hover:bg-sunken',
  danger: 'border border-danger-border text-danger hover:bg-problem-bg',
};

const sizes: Record<Size, string> = {
  sm: 'px-4 py-2 text-sm',
  md: 'px-5 py-2.5 text-[15px]',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  full = false,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${
        full ? 'w-full' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
