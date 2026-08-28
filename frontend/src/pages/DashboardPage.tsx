import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiGet } from "../lib/api";
import { Card, StatCard, EmptyState } from "../components/ui";
import { useAppStore } from "../store/appStore";
import type { Batch, Template } from "../lib/types";

const ACTIONS = [
  { to: "/batches", label: "Upload Excel", icon: "⬆" },
  { to: "/students", label: "Search Student", icon: "🔍" },
  { to: "/certificates", label: "Generate Certificate", icon: "🎓" },
  { to: "/bulk", label: "Bulk Generate", icon: "📦" },
  { to: "/templates", label: "Manage Templates", icon: "📝" },
  { to: "/settings", label: "Institution Settings", icon: "⚙" },
];

export default function DashboardPage() {
  const currentBatch = useAppStore((s) => s.currentBatch);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [activity, setActivity] = useState<any[]>([]);

  useEffect(() => {
    apiGet("/batches").then(setBatches).catch(() => {});
    apiGet("/templates").then(setTemplates).catch(() => {});
    apiGet("/certificates/activity").then(setActivity).catch(() => {});
  }, []);

  const totalStudents = batches.reduce((sum, b) => sum + (b.student_count || 0), 0);
  const totalGenerated = activity.reduce((sum, a) => sum + (a.count || 1), 0);
  const bulkJobs = activity.filter((a) => a.kind === "bulk").length;

  return (
    <div>
      <h1 className="font-serif text-2xl mb-1">Dashboard</h1>
      <p className="text-gray-500 text-sm mb-6">Overview of everything stored in EduCert.</p>

      <div className="grid grid-cols-5 gap-4 max-lg:grid-cols-2">
        <StatCard label="Excel Batches" value={batches.length} icon="📄" />
        <StatCard label="Total Students" value={totalStudents} icon="👥" />
        <StatCard label="Available Templates" value={templates.length} icon="🎓" />
        <StatCard label="Certificates Generated" value={totalGenerated} icon="✅" />
        <StatCard label="Bulk Jobs Run" value={bulkJobs} icon="📦" />
      </div>

      {!currentBatch && (
        <div className="mt-5 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-4 py-3 text-sm">
          No batch selected yet. <Link to="/batches" className="font-semibold underline">Upload or select an Excel batch →</Link>
        </div>
      )}

      <div className="text-sm font-bold mt-7 mb-3">Quick actions</div>
      <div className="grid grid-cols-3 gap-4 max-lg:grid-cols-1">
        {ACTIONS.map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className="flex items-center gap-3 px-4 py-3.5 rounded-lg border border-gray-200 bg-white text-sm font-semibold hover:border-gold hover:bg-[#fffdf7]"
          >
            <span className="text-gold text-lg">{a.icon}</span> {a.label}
          </Link>
        ))}
      </div>

      <div className="text-sm font-bold mt-7 mb-3">Recent activity</div>
      <Card>
        {activity.length ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase text-gray-500 border-b border-gray-200">
                <th className="py-2">Type</th>
                <th>Template</th>
                <th>Student</th>
                <th>Register No.</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {activity.map((a) => (
                <tr key={a.id} className="border-b border-gray-100 last:border-0">
                  <td className="py-2">{a.kind === "bulk" ? `Bulk (${a.count})` : "Single"}</td>
                  <td>{a.template_name}</td>
                  <td>{a.student_name || "—"}</td>
                  <td>{a.register_number || "—"}</td>
                  <td className="text-gray-500">{new Date(a.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <EmptyState icon="📋">No certificates generated yet.</EmptyState>
        )}
      </Card>
    </div>
  );
}
