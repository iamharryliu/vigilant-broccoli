import { SVGProps } from 'react';

// Lucide has no broccoli glyph; this follows its 24px grid and 2px round
// stroke so it sits beside lucide icons and inherits the text color.
export function BroccoliIcon({
  size = 24,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M8 14A3.5 3.5 0 0 1 6.2 7.2 3.5 3.5 0 0 1 12 4.2a3.5 3.5 0 0 1 5.8 3A3.5 3.5 0 0 1 16 14Z" />
      <path d="M10 14l-.8 7h5.6l-.8-7" />
      <path d="M12 14v-3" />
    </svg>
  );
}
