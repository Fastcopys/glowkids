import Image from "next/image";

export function ReportAuthorAvatar({
  firstName,
  lastName,
  profilePhoto,
}: {
  firstName: string;
  lastName: string;
  profilePhoto: string | null;
}) {
  const initials = `${firstName[0] ?? ""}${lastName[0] ?? ""}`.toUpperCase();

  return (
    <div className="report-author-avatar" title={`${firstName} ${lastName}`.trim()}>
      {profilePhoto
        ? <Image src={profilePhoto} alt={`Foto de ${firstName} ${lastName}`} width={44} height={44} unoptimized />
        : <span aria-label={`${firstName} ${lastName}`.trim()}>{initials}</span>}
    </div>
  );
}
