import type { HTMLAttributes, ReactNode } from 'react';

/*
  Card — a panel on the page.
  tone 'raised' is the normal cream card; 'sunken' is the quieter inset panel
  (used for inactive / secondary content). Radius and border come from tokens.

  Set `interactive` for cards that are clickable (open sessions, schedule
  blocks): adds a subtle lift + border emphasis on hover.
*/

type Tone = 'raised' | 'sunken';

type CardProps = HTMLAttributes<HTMLDivElement> & {
  tone?: Tone;
  interactive?: boolean;
  children: ReactNode;
};

const tones: Record<Tone, string> = {
  raised: 'bg-card border-line',
  sunken: 'bg-sunken border-line',
};

export default function Card({
  tone = 'raised',
  interactive = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  const hover = interactive
    ? 'cursor-pointer transition-[transform,box-shadow,border-color] ' +
      'duration-200 ease-out hover:-translate-y-0.5 hover:border-line-strong ' +
      'hover:shadow-[0_6px_20px_-12px_rgba(14,26,51,0.45)]'
    : '';

  return (
    <div
      className={`rounded-card border ${tones[tone]} ${hover} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
