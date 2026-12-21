import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Card } from "@/components/ui";
import { getProfile } from "@/lib/api";

export default function AttendanceQr({ initialQr }: { initialQr: string }) {
  const [qr, setQr] = useState(initialQr);

  // The server makes the QR for today's date; fetch it again so it changes after midnight.
  useEffect(() => {
    const load = () => getProfile().then((p) => setQr(p.attendanceQr)).catch(() => {});
    load();
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Card title="Attendance QR">
      <div className="flex flex-col items-center gap-3">
        {qr ? (
          <>
            <div className="rounded-xl bg-white p-4">
              <QRCodeSVG value={qr} size={240} marginSize={2} />
            </div>
            <p className="text-sm font-semibold text-ink">Show this to the warden. Valid only today.</p>
          </>
        ) : (
          <p className="text-sm text-muted">QR is not available. Please contact the hostel office.</p>
        )}
      </div>
    </Card>
  );
}
