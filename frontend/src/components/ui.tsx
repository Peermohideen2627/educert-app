export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-white border border-gray-200 rounded-xl p-5 ${className}`}>{children}</div>;
}

export function StatCard({ label, value, icon }: { label: string; value: React.ReactNode; icon: string }) {
  return (
    <Card className="p-4">
      <div className="text-lg opacity-50 float-right">{icon}</div>
      <div className="text-[11px] text-gray-500 uppercase tracking-wide">{label}</div>
      <div className="font-serif text-2xl mt-1.5">{value}</div>
    </Card>
  );
}

export function Btn({
  children,
  onClick,
  variant = "primary",
  size = "md",
  disabled,
  type = "button",
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "outline" | "gold" | "danger";
  size?: "md" | "sm";
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
}) {
  const base = "inline-flex items-center gap-1.5 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed";
  const sizes = size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-4 py-2.5 text-sm";
  const variants: Record<string, string> = {
    primary: "bg-navy text-white hover:bg-navy-2",
    outline: "border border-gray-300 text-gray-800 hover:border-navy bg-white",
    gold: "bg-gold text-white hover:bg-[#a17f28]",
    danger: "border border-red-600 text-red-600 bg-white hover:bg-red-50",
  };
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`${base} ${sizes} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
}

export function EmptyState({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <div className="text-center py-16 text-gray-500">
      <div className="text-4xl mb-2.5">{icon}</div>
      {children}
    </div>
  );
}

export function Pill({ tone, children }: { tone: "ok" | "warn" | "bad"; children: React.ReactNode }) {
  const map = { ok: "bg-emerald-50 text-emerald-700", warn: "bg-amber-50 text-amber-700", bad: "bg-red-50 text-red-700" };
  return <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${map[tone]}`}>{children}</span>;
}

export function Banner({ tone, children }: { tone: "ok" | "warn" | "bad"; children: React.ReactNode }) {
  const map = {
    ok: "bg-emerald-50 border-emerald-200 text-emerald-800",
    warn: "bg-amber-50 border-amber-200 text-amber-800",
    bad: "bg-red-50 border-red-200 text-red-800",
  };
  return <div className={`border rounded-lg px-3.5 py-2.5 text-sm ${map[tone]}`}>{children}</div>;
}
