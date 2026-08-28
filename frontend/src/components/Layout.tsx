import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { clearToken } from "../lib/api";
import { useAppStore } from "../store/appStore";

const NAV = [
  { to: "/", label: "Dashboard", icon: "▤" },
  { to: "/batches", label: "Excel Batches", icon: "📄" },
  { to: "/students", label: "Students", icon: "👥" },
  { to: "/certificates", label: "Certificates", icon: "🎓" },
  { to: "/bulk", label: "Bulk Generation", icon: "📦" },
  { to: "/templates", label: "Templates", icon: "📝" },
  { to: "/settings", label: "Settings", icon: "⚙" },
];

export default function Layout() {
  const navigate = useNavigate();
  const currentBatch = useAppStore((s) => s.currentBatch);

  function logout() {
    clearToken();
    navigate("/login");
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-60 shrink-0 bg-navy text-white flex flex-col p-3.5">
        <div className="flex items-center gap-2.5 px-2 pb-5 border-b border-white/10 mb-3.5">
          <div className="w-8.5 h-8.5 w-9 h-9 rounded-lg bg-gradient-to-br from-gold to-[#8f6d1e] flex items-center justify-center font-serif font-bold text-navy text-base">
            EC
          </div>
          <div>
            <div className="font-serif font-semibold text-[17px] leading-tight">EduCert</div>
            <div className="text-[10px] text-white/55 tracking-wide uppercase">Generator</div>
          </div>
        </div>
        <nav className="flex flex-col gap-0.5">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium border ${
                  isActive
                    ? "bg-white/10 text-white border-white/10"
                    : "text-white/70 border-transparent hover:bg-white/5 hover:text-white"
                }`
              }
            >
              <span className="w-4.5 text-center">{n.icon}</span> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto text-[11px] text-white/40 px-2 pt-3 leading-relaxed">
          Student data is never sent anywhere except this app's own database. No third parties, no ads.
        </div>
        <button
          onClick={logout}
          className="mt-3 text-xs text-white/60 hover:text-white border border-white/15 rounded-lg py-2 hover:bg-white/5"
        >
          Log out
        </button>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 shrink-0 bg-white border-b border-gray-200 flex items-center justify-between px-6">
          <div className="text-sm text-gray-500 flex items-center gap-2">
            {currentBatch ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                Current batch: <strong className="text-gray-800">{currentBatch.name}</strong>
                <span className="text-gray-400">· {currentBatch.student_count} students</span>
              </>
            ) : (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                No batch selected
              </>
            )}
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-7 pb-16">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
