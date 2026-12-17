import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions";
import SideLinks from "./SideLinks";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="adm">
      <aside className="adm-side">
        <Link className="brand" href="/admin">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="m" src="/brand/logo-mark.png" alt="" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-word.png" alt="FREKVNCY admin" />
        </Link>
        <SideLinks />
        <div className="bottom">
          <Link href="/" target="_blank">
            View site
          </Link>
          <form action={logout}>
            <button type="submit" style={{ width: "100%" }}>
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <div className="adm-main">{children}</div>
    </div>
  );
}
