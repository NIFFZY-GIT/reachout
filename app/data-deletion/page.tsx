import Link from "next/link";
import { ArrowLeft, Trash2 } from "lucide-react";

export default function DataDeletionPage() {
  return (
    <main className="min-h-screen bg-[#0B141A] text-[#E9EDEF] py-8 sm:py-16">
      <article className="container-shell max-w-3xl">
        <Link
          href="/"
          className="inline-flex min-h-[36px] items-center gap-2 text-sm font-medium text-[#8696A0] transition hover:text-[#00A884] mb-6 sm:mb-8"
        >
          <ArrowLeft size={16} /> Back to ReachOut
        </Link>
        <div className="flex items-center gap-3 mb-6 sm:mb-8">
          <div className="grid size-11 sm:size-12 shrink-0 place-items-center rounded-2xl bg-[#00A884]/20 text-[#00A884]">
            <Trash2 size={22} className="sm:size-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold md:text-4xl text-[#E9EDEF]">Data Deletion</h1>
            <p className="text-xs sm:text-sm text-[#8696A0] mt-1">Transparency regarding your data lifecycle</p>
          </div>
        </div>
        <div className="space-y-5 sm:space-y-6 rounded-2xl border border-[#222E35] bg-[#111B21] p-4 sm:p-6 md:p-8 text-xs sm:text-sm leading-relaxed sm:leading-7 text-[#8696A0] shadow-xl">
          <p>
            An administrator can enable or disable automatic deletion of user-visible conversation records separately for each user. When enabled, records are scheduled for deletion after a 10-minute grace period and the chat interface is cleared immediately upon sign-out.
          </p>
          <p>
            When automatic deletion is enabled, our background deletion worker permanently removes user-facing message records after the grace period. Disabling automatic deletion cancels queued deletions.
          </p>
          <p>
            Historical records needed by the support administrator—including conversations and private administrator notes—are securely retained for safety and accountability. Administrative retention is not cleared by user logout.
          </p>
          <p>
            To request full account deletion or legally required removal assistance, please contact our team directly at{" "}
            <a className="font-semibold text-[#00A884] underline underline-offset-4 hover:text-[#25D366]" href="mailto:info@zevarone.com">
              info@zevarone.com
            </a>.
          </p>
        </div>
      </article>
    </main>
  );
}
