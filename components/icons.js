// Lightweight inline icon set (stroke-based, inherits currentColor).

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

export const Icon = {
  Home: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M9.5 21v-6h5v6" />
    </svg>
  ),
  Stats: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M5 20V10" />
      <path d="M12 20V4" />
      <path d="M19 20v-7" />
    </svg>
  ),
  Card: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <rect x="2.5" y="5" width="19" height="14" rx="3" />
      <path d="M2.5 9.5h19" />
    </svg>
  ),
  Grid: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
    </svg>
  ),
  Send: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M21 3 10.5 13.5" />
      <path d="M21 3l-6.5 18-4-8-8-4Z" />
    </svg>
  ),
  Receive: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M12 4v12" />
      <path d="m7 11 5 5 5-5" />
      <path d="M5 20h14" />
    </svg>
  ),
  History: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
      <path d="M5 3v4h4" />
      <path d="M12 8v4.5l3 1.8" />
    </svg>
  ),
  Building: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M4 21V6l8-3 8 3v15" />
      <path d="M4 21h16" />
      <path d="M9 9h.01M12 9h.01M15 9h.01M9 13h.01M12 13h.01M15 13h.01" />
      <path d="M10 21v-4h4v4" />
    </svg>
  ),
  Bell: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </svg>
  ),
  Fuel: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16" />
      <path d="M3 21h13M7 8h5" />
      <path d="M15 10h2a2 2 0 0 1 2 2v4.5a1.5 1.5 0 0 0 3 0V9l-3-3" />
    </svg>
  ),
  Utensils: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M7 3v8a2 2 0 0 0 4 0V3M9 3v18" />
      <path d="M17 21V3c-2 1.5-3 4-3 7v3h3" />
    </svg>
  ),
  Heart: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
    </svg>
  ),
  Car: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M5 16V11l2-5h10l2 5v5" />
      <path d="M3 16h18v3H3zM5 11h14" />
      <circle cx="7.5" cy="19" r="1.5" />
      <circle cx="16.5" cy="19" r="1.5" />
    </svg>
  ),
  Ticket: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4Z" />
      <path d="M13 6v12" strokeDasharray="2 2" />
    </svg>
  ),
  Pulse: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M3 12h4l2-5 4 10 2-5h6" />
    </svg>
  ),
  Mail: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  ),
  Chat: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M4 5.5h16v11H9l-4 3.5v-3.5H4Z" />
      <path d="M8 10h8M8 13h5" />
    </svg>
  ),
  Image: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.4" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m4.5 17 4.5-4.5 4 3.5 3-2.5 3.5 3.5" />
    </svg>
  ),
  Paperclip: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M20 11.5 12 19.5a5 5 0 0 1-7-7l8-8a3.3 3.3 0 0 1 4.7 4.7l-8 8a1.6 1.6 0 0 1-2.4-2.4l7.3-7.3" />
    </svg>
  ),
  Send2: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M4 12 20 4l-6 16-3-7-7-1Z" />
    </svg>
  ),
  Eye: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  EyeOff: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M3 3l18 18" />
      <path d="M10.6 6.1A9.7 9.7 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.4 4.1" />
      <path d="M6.3 7.9A17 17 0 0 0 2.5 12S6 18 12 18a9.6 9.6 0 0 0 3.4-.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  ),
  Shield: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  Plus: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  ArrowLeft: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  ),
  ArrowRight: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  ),
  ChevronRight: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  ),
  Check: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="m5 12 5 5 9-11" />
    </svg>
  ),
  Copy: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <rect x="9" y="9" width="11" height="11" rx="2.4" />
      <path d="M5 15V5a2 2 0 0 1 2-2h8" />
    </svg>
  ),
  Search: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </svg>
  ),
  Snowflake: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M12 2v20M2 12h20" />
      <path d="m5 5 14 14M19 5 5 19" />
    </svg>
  ),
  Lock: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.4" />
      <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
    </svg>
  ),
  Trash: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M4 7h16" />
      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  ),
  QR: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <rect x="3.5" y="3.5" width="6" height="6" rx="1.2" />
      <rect x="14.5" y="3.5" width="6" height="6" rx="1.2" />
      <rect x="3.5" y="14.5" width="6" height="6" rx="1.2" />
      <path d="M14.5 14.5h3v3M20.5 20.5v.01M17.5 20.5v.01M20.5 14.5v3" />
    </svg>
  ),
  Share: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6" />
    </svg>
  ),
  Bank: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M3 10 12 4l9 6" />
      <path d="M5 10v8M9 10v8M15 10v8M19 10v8" />
      <path d="M3 21h18" />
    </svg>
  ),
  Bolt: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M13 2 4 14h7l-1 8 9-12h-7Z" />
    </svg>
  ),
  Globe: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18" />
    </svg>
  ),
  User: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6" />
    </svg>
  ),
  Doc: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M6 3h8l4 4v14H6Z" />
      <path d="M14 3v4h4" />
      <path d="M9 13h6M9 17h6" />
    </svg>
  ),
  Settings: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2-1.2l-.3-2.5H10l-.3 2.5a7 7 0 0 0-2 1.2l-2.3-1-2 3.4 2 1.5A7 7 0 0 0 5 12a7 7 0 0 0 .1 1.2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2 1.2l.3 2.5h4l.3-2.5a7 7 0 0 0 2-1.2l2.3 1 2-3.4-2-1.5A7 7 0 0 0 19 12Z" />
    </svg>
  ),
  Logout: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M15 5V4H5v16h10v-1" />
      <path d="M10 12h10m0 0-3-3m3 3-3 3" />
    </svg>
  ),
  Wallet: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <rect x="3" y="6" width="18" height="14" rx="3" />
      <path d="M3 10h18" />
      <circle cx="16.5" cy="14.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  ),
  Clock: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  ),
  Sun: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2.4M12 19.1v2.4M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.6 19.4l1.7-1.7M17.7 6.3l1.7-1.7" />
    </svg>
  ),
  Moon: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />
    </svg>
  ),
  ChevronDown: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="m6 9.5 6 6 6-6" />
    </svg>
  ),
  Menu: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  ),
  Close: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  ),
  Leaf: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M20 4c0 9-5.5 14-12 14a6 6 0 0 1 0-12c4 0 6-2 12-2Z" />
      <path d="M4 20c3-6 7-9 12-11" />
    </svg>
  ),
  Umbrella: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M3 12a9 9 0 0 1 18 0Z" />
      <path d="M12 12v6.5a2.5 2.5 0 0 0 5 0" />
    </svg>
  ),
  Handshake: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="m2.5 12.5 4-4 3.5 3 2-2 5.5 5.5" />
      <path d="m13 17 2 2 6.5-6.5-5-5-3 1" />
      <path d="m8 8-3.5-1L2 9.5" />
    </svg>
  ),
  Growth: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M3 20h18" />
      <path d="m4 15 5-5 4 3 6.5-7" />
      <path d="M15 6h5v5" />
    </svg>
  ),
  Phone: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 5.2 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.6a2 2 0 0 1-.5 2.1L9 10.7a16 16 0 0 0 4.3 4.3l1.3-1.3a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.7a2 2 0 0 1 1.7 2Z" />
    </svg>
  ),
  Calendar: (p) => (
    <svg viewBox="0 0 24 24" {...base} {...p}>
      <rect x="3" y="4" width="18" height="17" rx="2.5" />
      <path d="M3 9h18M8 2v4M16 2v4" />
    </svg>
  ),
};

export function CategoryIcon({ category, className }) {
  const map = {
    Income: Icon.Receive,
    Business: Icon.Building,
    Shopping: Icon.Wallet,
    Groceries: Icon.Wallet,
    Travel: Icon.Globe,
    Transfer: Icon.Send,
    Refund: Icon.Receive,
    Interest: Icon.Bolt,
    Bills: Icon.Doc,
    Subscriptions: Icon.Bolt,
    Gas: Icon.Fuel,
    Food: Icon.Utensils,
    Charity: Icon.Heart,
    Transport: Icon.Car,
    Entertainment: Icon.Ticket,
    Health: Icon.Pulse,
  };
  const C = map[category] || Icon.Wallet;
  return <C className={className} />;
}
