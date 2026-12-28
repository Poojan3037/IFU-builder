import { buildAccountExport } from "@/features/account/queries";
import { formatDate } from "@/lib/dates";
import { getSession } from "@/server/services/session";

/** NFR-PRV-04: the signed-in user downloads their own data. Only ever their own: scoped by session user id. */
export const GET = async () => {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });

  try {
    const data = await buildAccountExport(session.user.id);
    const fileName = `smart-ifu-builder-data-${formatDate(new Date())}.json`;
    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("account export failed", { userId: session.user.id, error });
    return new Response("Export unavailable", { status: 500 });
  }
};
