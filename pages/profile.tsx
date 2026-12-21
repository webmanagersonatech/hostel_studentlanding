import { useEffect, useRef, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import Link from "next/link";
import { Camera, ChevronRight, KeyRound, Loader2, LogOut, Trash2 } from "lucide-react";
import PortalShell from "@/components/PortalShell";
import { Card, Info, outlineBtn, primaryBtn } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { errMsg, fileUrl, updateProfile } from "@/lib/api";
import { fmtDate, levelLabel, yearLabel } from "@/lib/format";
import AttendanceQr from "@/components/AttendanceQr";

const MAX_PHOTO = 200 * 1024; // the server accepts files up to 200 KB
export default function ProfilePage() {
  const { profile, setProfile, signOut } = usePortal();
  const [editing, setEditing] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // Free the temporary preview URL.
  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);

  if (!profile) return <PortalShell title="Profile">{null}</PortalShell>;

  const startEdit = () => {
    setPhotoFile(null);
    setPhotoPreview("");
    setRemovePhoto(false);
    setError("");
    setEditing(true);
  };

  const cancel = () => {
    setEditing(false);
    setPhotoFile(null);
    setPhotoPreview("");
    setRemovePhoto(false);
    setError("");
  };

  const pickPhoto = (file?: File) => {
    if (!file) return;
    if (!/\.(jpe?g|png|webp)$/i.test(file.name)) {
      toast.error("Photo must be a JPG, PNG or WEBP image.");
      return;
    }
    if (file.size > MAX_PHOTO) {
      toast.error("Photo must be 200 KB or smaller.");
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setRemovePhoto(false);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!photoFile && !removePhoto) return setError("Choose a new photo first.");

    const fd = new FormData();
    if (photoFile) fd.append("studentPhoto", photoFile);
    else if (removePhoto) fd.append("removePhoto", "true");

    setSaving(true);
    setError("");
    try {
      const updated = await updateProfile(fd);
      setProfile(updated);
      toast.success("Photo updated.");
      cancel();
    } catch (err) {
      setError(errMsg(err, "Could not update your photo."));
    } finally {
      setSaving(false);
    }
  };

  const savedPhoto = fileUrl(profile.studentPhoto);
  const shownPhoto = editing ? (removePhoto ? "" : photoPreview || savedPhoto) : savedPhoto;
  const place = [profile.city, profile.state, profile.country].filter(Boolean).join(", ");

  return (
    <PortalShell title="Profile">
      <Card>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div className="flex flex-col items-center gap-2">
            {shownPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shownPhoto} alt="Student" className="h-28 w-28 rounded-full border border-line object-cover" />
            ) : (
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-harbor text-4xl font-bold text-white">
                {(profile.firstname || "S").charAt(0).toUpperCase()}
              </div>
            )}
            {editing && (
              <div className="flex flex-col items-center gap-1">
                <input ref={fileRef} type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ""; }} />
                <button type="button" onClick={() => fileRef.current?.click()} className="flex items-center gap-1.5 text-sm font-semibold text-harbor hover:underline">
                  <Camera className="h-4 w-4" /> Change photo
                </button>
                {(savedPhoto || photoFile) && !removePhoto && (
                  <button type="button" onClick={() => { setPhotoFile(null); setPhotoPreview(""); setRemovePhoto(!!savedPhoto); }} className="flex items-center gap-1.5 text-xs text-coral hover:underline">
                    <Trash2 className="h-3.5 w-3.5" /> Remove photo
                  </button>
                )}
                <span className="text-xs text-muted">JPG, PNG or WEBP, up to 200 KB</span>
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h2 className="text-xl font-bold text-ink">{profile.name}</h2>
            <p className="text-sm text-muted">{profile.studentCode}</p>
            <p className="mt-1 text-sm text-muted">{profile.hostelName}</p>
          </div>
          {!editing && (
            <button onClick={startEdit} className={outlineBtn}>
              <Camera className="h-4 w-4" /> Change photo
            </button>
          )}
        </div>
      </Card>

      <AttendanceQr initialQr={profile.attendanceQr} />

      <Card title="Hostel & course details">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Info label="Student ID" value={profile.studentCode} />
          <Info label="Register no." value={profile.regNo} />
          <Info label="Hostel" value={profile.hostelName} />
          <Info
            label="Room"
            value={profile.allocation ? `${profile.allocation.block} · Room ${profile.allocation.room} · Bed ${profile.allocation.bedNo}` : "Not allotted yet"}
          />
          <Info label="College" value={profile.college} />
          <Info label="Programme" value={profile.program} />
          <Info label="Level" value={levelLabel(profile.level)} />
          <Info label="Year of study" value={profile.year ? yearLabel(profile.year) : ""} />
          <Info label="Academic year" value={profile.academicYear} />
        </dl>
      </Card>

      <Card title="Personal details">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Info label="Full name" value={profile.name} />
          <Info label="Date of birth" value={fmtDate(profile.dob)} />
          <Info label="Gender" value={profile.gender} />
          <Info label="Category" value={profile.category} />
          <Info label="Aadhaar" value={profile.aadhaarMasked} />
          <Info label="Username" value={profile.username} />
        </dl>
        <p className="mt-4 text-xs text-muted">To correct your name, date of birth, Aadhaar, course or year, please contact the hostel office.</p>
      </Card>

      <Card title="Contact & address">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Info label="Phone" value={profile.phone} />
          <Info label="Email" value={profile.email} />
          <Info label="Guardian name" value={profile.guardianName} />
          <Info label="Guardian phone" value={profile.guardianPhone} />
          <Info label="City / State / Country" value={place} />
          <div className="sm:col-span-2 lg:col-span-3">
            <Info label="Address" value={profile.address} />
          </div>
        </dl>
        <p className="mt-4 text-xs text-muted">You can change only your photo. To correct your phone, address or any other detail, please contact the hostel office.</p>
      </Card>

      {editing && (
        <form onSubmit={save} noValidate>
          <Card title="Update photo">
            <p className="text-sm text-muted">Pick a new photo above, then save. Your other details can only be changed by the hostel office.</p>
            {error && <p className="mt-4 rounded-lg bg-coral-soft px-3 py-2 text-sm text-coral">{error}</p>}
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={cancel} className={outlineBtn} disabled={saving}>
                Cancel
              </button>
              <button type="submit" className={primaryBtn} disabled={saving || (!photoFile && !removePhoto)}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? "Saving…" : "Save photo"}
              </button>
            </div>
          </Card>
        </form>
      )}

      <Card title="Account">
        <div className="-mx-2 space-y-1">
          <Link href="/change-password" className="flex items-center justify-between rounded-2xl px-3 py-3 font-bold text-ink transition hover:bg-mist">
            <span className="flex items-center gap-3">
              <KeyRound className="h-5 w-5 text-lagoon" /> Change password
            </span>
            <ChevronRight className="h-5 w-5 text-muted" />
          </Link>
          <button onClick={signOut} className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left font-bold text-coral transition hover:bg-coral-soft">
            <LogOut className="h-5 w-5" /> Log out
          </button>
        </div>
      </Card>
    </PortalShell>
  );
}
