type P = { className?: string };
const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", viewBox: "0 0 24 24", "aria-hidden": true } as const;

export const IconCard = ({ className }: P) => (<svg {...base} className={className}><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M2.5 10h19M6 15h5" /></svg>);
export const IconCalendar = ({ className }: P) => (<svg {...base} className={className}><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18M8 3v4M16 3v4M8 14h2M12 14h2M16 14h.01M8 17.5h2M12 17.5h2" /></svg>);
export const IconBag = ({ className }: P) => (<svg {...base} className={className}><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></svg>);
export const IconTrophy = ({ className }: P) => (<svg {...base} className={className}><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4" /></svg>);
export const IconHome = ({ className }: P) => (<svg {...base} className={className}><path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5h4v5" /></svg>);
export const IconPeople = ({ className }: P) => (<svg {...base} className={className}><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0M15 15.2A4.4 4.4 0 0 1 20.5 19" /></svg>);
export const IconStore = ({ className }: P) => (<svg {...base} className={className}><path d="M4 9.5 5.5 4h13L20 9.5M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5 12.5V20h14v-7.5M10 20v-4h4v4" /></svg>);
export const IconGear = ({ className }: P) => (<svg {...base} className={className}><circle cx="12" cy="12" r="3" /><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" /></svg>);
export const IconShield = ({ className }: P) => (<svg {...base} className={className}><path d="M12 3 4.5 6v5.5c0 4.4 3 7.8 7.5 9.5 4.5-1.7 7.5-5.1 7.5-9.5V6L12 3Z" /><path d="m8.8 12 2.4 2.4L15.6 9.8" /></svg>);
export const IconCrown = ({ className }: P) => (<svg {...base} className={className}><path d="m3.5 8 4.5 4 4-7 4 7 4.5-4-1.5 10h-14L3.5 8Z" /><path d="M6 21h12" /></svg>);
export const IconMegaphone = ({ className }: P) => (<svg {...base} className={className}><path d="M3.5 10v4h3l7 4V6l-7 4h-3ZM17 9.5a3.5 3.5 0 0 1 0 5" /></svg>);
export const IconArrow = ({ className }: P) => (<svg {...base} className={className}><path d="M5 12h14M13 6l6 6-6 6" /></svg>);
