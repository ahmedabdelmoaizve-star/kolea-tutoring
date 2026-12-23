import { SiteHeader } from "@/components/SiteHeader";
import { FeedPage } from "@/components/feed/FeedPage";

export default function Page() {
  return (
    <div className="min-h-screen page-bg">
      <SiteHeader />
      <main className="container-shell py-10">
        <div className="mb-6">
          <p className="passit-eyebrow"><span className="passit-eyebrow-dot" /> EduPlus</p>
          <h1 className="text-3xl font-extrabold text-[#163f31] mt-2" style={{fontFamily:"var(--font-display)"}}>Teacher Posts</h1>
          <p className="text-[#6a7d76] mt-2">Announcements, questions, and live lesson posts from teachers.</p>
        </div>
        <FeedPage />
      </main>
    </div>
  );
}
