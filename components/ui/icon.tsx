import type { SVGProps } from "react";

const paths = {
  arrow: <><path d="M20 12H4" /><path d="m10 6-6 6 6 6" /></>,
  back: <><path d="M4 12h16" /><path d="m14 6 6 6-6 6" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></>,
  alert: <><path d="M10.4 4.4 3 17.5A1.6 1.6 0 0 0 4.4 20h15.2a1.6 1.6 0 0 0 1.4-2.5L13.6 4.4a1.8 1.8 0 0 0-3.2 0Z" /><path d="M12 9v4m0 3h.01" /></>,
  message: <path d="M20 11a7 7 0 0 1-7 7H5l1.5-3A7 7 0 1 1 20 11Z" />,
  link: <><path d="m10 13 4-4m-6 5-1 1a3 3 0 0 0 4 4l3-3a3 3 0 0 0 0-4m2-2 1-1a3 3 0 0 0-4-4l-3 3a3 3 0 0 0 0 4" /></>,
  file: <><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Z" /><path d="M13 3v7h7M8 14h8m-8 3h5" /></>,
  download: <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />,
  print: <><path d="M7 8V3h10v5M7 16H4V9h16v7h-3M7 14h10v7H7zm9-3h.01" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
  shield: <><path d="M12 3 4.5 6v5c0 4.7 3.2 7.8 7.5 10 4.3-2.2 7.5-5.3 7.5-10V6Z" /><path d="m9 12 2 2 4-4" /></>,
};

export function Icon({ name, className = "", ...props }: SVGProps<SVGSVGElement> & { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" focusable="false" className={`size-5 shrink-0 ${className}`} {...props}>
      {paths[name]}
    </svg>
  );
}
