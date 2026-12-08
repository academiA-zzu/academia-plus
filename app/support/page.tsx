import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { StudentShell } from "@/components/StudentShell";
import { StaffShell } from "@/components/StaffShell";
import { SupportChat } from "@/components/SupportChat";
import { supportSnapshot } from "./actions";
import {
  adminGroups,
  adminLinks,
  facultyGroups,
  facultyLinks,
} from "@/lib/staff-nav";

/** Team AcademiA+ support for every signed-in role. */
export default async function SupportPage() {
  const { user, profile } = await getSessionProfile();
  if (!user) redirect("/signin?next=/support");
  if (!profile) redirect("/no-profile");

  const snapshot = await supportSnapshot(user.id);
  const chat = (
    <SupportChat
      ownerId={user.id}
      initialMessages={snapshot.ok ? snapshot.messages : []}
      initialSelfId={user.id}
      admin={profile.role === "admin"}
    />
  );

  if (profile.role === "student") {
    return (
      <StudentShell
        profile={profile}
        current="/support"
        title="Contact Team AcademiA+"
        subtitle="Live chat with the project team, plus a direct email link below."
      >
        {chat}
        <ContactEmail />
      </StudentShell>
    );
  }

  const admin = profile.role === "admin";
  return (
    <StaffShell
      profile={profile}
      area={admin ? "Administration" : "Faculty workspace"}
      links={admin ? adminLinks : facultyLinks}
      groups={admin ? adminGroups : facultyGroups}
      title="Team AcademiA+ support"
      subtitle="Live chat with the project team, plus a direct email link below."
      current="/support"
      badge={admin ? "Admin" : "Faculty"}
    >
      {chat}
      <ContactEmail />
    </StaffShell>
  );
}

function ContactEmail() {
  return (
    <div className="mt-4 rounded-2xl border border-[#e5e7eb] bg-white p-5">
      <h2 className="text-[13px] font-semibold text-[#0f172a]">
        Email the team
      </h2>
      <p className="mt-1.5 text-[12px] leading-relaxed text-[#475569]">
        Project coordinator: Nakhkhottro Mustafi · Team AcademiA+
      </p>
      <a
        href="mailto:nakhkhottro@gmail.com?subject=AcademiA%2B%20support&body=Hello%20Team%20AcademiA%2B%2C%0A%0A"
        className="mt-3 inline-block rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3.5 py-2 text-[12px] font-medium text-[#1d4ed8] hover:bg-[#dbeafe]"
      >
        nakhkhottro@gmail.com
      </a>
      <p className="mt-2 text-[10.5px] text-[#64748b]">
        This opens your own email application with the subject already filled
        in.
      </p>
    </div>
  );
}
