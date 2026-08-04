import { AdminDashboard } from "@/components/AdminDashboard/AdminDashboard";
import { SiteDataSync } from "@/components/SiteDataSync";
import { PlayerProvider } from "@/context/playerStore";
import { getMatchesAction } from "@/actions/matchActions";
import { getPlayersAction } from "@/actions/playerActions";
import { getAdminAlbumStickersAction } from "@/actions/albumActions";
import { hasAdminSession } from "@/lib/adminAuth";
import { ToastContainer } from "react-toastify";
import { AdminLogin } from "./AdminLogin";
import "./admin.scss";

export default async function AdminRoute() {
  if (!(await hasAdminSession())) return <AdminLogin />;

  const [playersResult, matchesResult, stickersResult] = await Promise.all([
    getPlayersAction(),
    getMatchesAction(),
    getAdminAlbumStickersAction(),
  ]);

  return (
    <PlayerProvider
      initialPlayers={playersResult.success ? playersResult.data : []}
      initialError={playersResult.success ? null : playersResult.error}
    >
      <SiteDataSync />
      <ToastContainer />
      <AdminDashboard
        nowIso={new Date().toISOString()}
        initialMatches={matchesResult.success ? matchesResult.data : []}
        initialMatchesError={matchesResult.success ? null : matchesResult.error}
        initialStickers={stickersResult.success ? stickersResult.data : []}
        initialStickersError={stickersResult.success ? null : stickersResult.error}
      />
    </PlayerProvider>
  );
}
