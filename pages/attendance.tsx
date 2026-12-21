import { useCallback, useEffect, useState } from "react";
import PortalShell from "@/components/PortalShell";
import { Card, EmptyState, ErrorBox, Ring, Spinner, StatusBadge } from "@/components/ui";
import { errMsg, getAttendance, type MyAttendance } from "@/lib/api";
import { fmtDate } from "@/lib/format";

const SESSIONS = ["morning", "afternoon", "evening"];

export default function AttendancePage() {
  const [data, setData] = useState<MyAttendance | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await getAttendance());
    } catch (e) {
      setError(errMsg(e, "Could not load your attendance."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <PortalShell title="Attendance" subtitle="Your attendance, day by day">
      {error ? (
        <ErrorBox onRetry={load}>{error}</ErrorBox>
      ) : !data ? (
        <Spinner />
      ) : !data.total ? (
        <EmptyState>No attendance has been recorded yet.</EmptyState>
      ) : (
        <div className="space-y-4">
          <Card title="Overall">
            <div className="flex items-center gap-4">
              <Ring value={data.percent / 100} tone="leaf">{data.percent}%</Ring>
              <p className="text-sm">Present in {data.present} of {data.total} sessions</p>
            </div>
          </Card>
          <Card title="Day by day">
            <ul className="divide-y">
              {data.days.map((d) => (
                <li key={d.date} className="py-3">
                  <div className="flex justify-between text-sm font-medium">
                    <span>{fmtDate(d.date)}{d.onLeave ? " (approved leave)" : ""}</span>
                    <span>{d.percent}%</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SESSIONS.filter((s) => d.sessions[s]).map((s) => (
                      <StatusBadge key={s} status={d.sessions[s]} label={`${s[0].toUpperCase()}${s.slice(1)}: ${d.sessions[s]}`} />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </PortalShell>
  );
}
