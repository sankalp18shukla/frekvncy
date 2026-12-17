import Icon from "./Icon";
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
        <span className="rail-label">Workspace</span>
        <SideLinks />
        <div className="bottom">
          <Link href="/" target="_blank">
            <Icon name="arrow" /> View site
          </Link>
          <form action={logout}>
            <button type="submit" style={{ width: "100%" }}>
              <Icon name="exit" /> Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="adm-main">
        <header className="adm-top"><span>FREKVNCY <i>/</i> Event management</span><span className="team">Team admin <b>F</b></span></header>
        <div className="adm-content">{children}</div>
      </main>
    </div>
  );
}
