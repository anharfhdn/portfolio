import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { logError } from "@/lib/logger";
import { isAdminRequest } from "@/lib/admin";

async function adminClient() {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!url || !key) {
    throw new Error(
      "Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env",
    );
  }
  return await getSupabaseAdmin();
}

function jsonResponse(data: any, status = 200) {
  return new Response(JSON.stringify({ data }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function jsonError(message: string, status = 500) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}


export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const slug = url.searchParams.get("slug");
    const includeAll =
      url.searchParams.get("scope") === "admin" && isAdminRequest(req);

    const supabaseAdmin = await adminClient();
    let query = supabaseAdmin.from("skills").select("*");

    if (slug) {
      query = query.eq("slug", slug);
    }
    if (!includeAll) {
      query = query.eq("status", "published");
    }

    const { data, error } = await query.order("display_order", {
      ascending: true,
    });

    if (error) return jsonError(error.message, 500);
    return jsonResponse(data ?? [], 200);
  } catch (err: any) {
    logError("api/skills", err);
    return jsonError(err.message || "Unknown error", 500);
  }
}

export async function POST(req: Request) {
  try {
    if (!isAdminRequest(req)) return jsonError("Unauthorized", 401);
    const body = await req.json();
    let skills = body?.skills ?? body?.skill ?? body;

    if (!skills) {
      return jsonError("Missing skill(s) in request body", 400);
    }

    if (!Array.isArray(skills)) skills = [skills];

    const allowedCols = [
      "id",
      "title",
      "slug",
      "skill_group",
      "items",
      "icons",
      "display_order",
      "status",
      "created_at",
      "updated_at",
      "owner",
    ];

    const prepared = skills.map((s: any) => {
      const out: any = {};
      out.status = s.status || "draft";

      for (const col of allowedCols) {
        if (col === "status") continue;
        if (col === "created_at") {
          out.created_at = s.created_at ?? new Date().toISOString();
          continue;
        }
        if (col === "updated_at") {
          out.updated_at = new Date().toISOString();
          continue;
        }
        if (s[col] !== undefined) out[col] = s[col];
      }
      return out;
    });

    const supabaseAdmin = await adminClient();
    const { data, error } = await supabaseAdmin
      .from("skills")
      .upsert(prepared, { onConflict: "slug" })
      .select();
    if (error) return jsonError(error.message, 500);

    return jsonResponse(data ?? [], 200);
  } catch (err) {
    logError("api/skills", err);
    return jsonError((err as any).message || "Unknown error", 500);
  }
}

export async function PUT(req: Request) {
  try {
    if (!isAdminRequest(req)) return jsonError("Unauthorized", 401);
    const body = await req.json();
    const { slug, updates, action } = body;

    if (
      action &&
      ["archive", "unarchive", "publish", "draft"].includes(action)
    ) {
      if (!slug) return jsonError("slug required for status change", 400);

      const supabaseAdmin = await adminClient();

      let newStatus: string;
      switch (action) {
        case "archive":
          newStatus = "archived";
          break;
        case "unarchive":
          newStatus = "published";
          break;
        case "publish":
          newStatus = "published";
          break;
        case "draft":
          newStatus = "draft";
          break;
        default:
          newStatus = "draft";
      }

      const { data, error } = await supabaseAdmin
        .from("skills")
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("slug", slug)
        .select()
        .single();

      if (error) return jsonError(error.message, 500);
      return jsonResponse(data ?? null, 200);
    }

    if (!slug || !updates) return jsonError("slug and updates required", 400);

    const supabaseAdmin = await adminClient();
    const normalizedUpdates: any = {
      ...updates,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabaseAdmin
      .from("skills")
      .update(normalizedUpdates)
      .eq("slug", slug)
      .select()
      .single();

    if (error) return jsonError(error.message, 500);
    return jsonResponse(data ?? null, 200);
  } catch (err) {
    logError("api/skills", err);
    return jsonError((err as any).message || "Unknown error", 500);
  }
}

export async function DELETE(req: Request) {
  try {
    if (!isAdminRequest(req)) return jsonError("Unauthorized", 401);
    const url = new URL(req.url);
    const slug = url.searchParams.get("slug");
    const permanent = url.searchParams.get("permanent") === "true";

    if (!slug) return jsonError("slug query param required", 400);

    const supabaseAdmin = await adminClient();

    if (permanent) {
      const { error } = await supabaseAdmin
        .from("skills")
        .delete()
        .eq("slug", slug);
      if (error) return jsonError(error.message, 500);
      return jsonResponse({ ok: true }, 200);
    } else {
      const { data, error } = await supabaseAdmin
        .from("skills")
        .update({
          status: "archived",
          updated_at: new Date().toISOString(),
        })
        .eq("slug", slug)
        .select()
        .single();

      if (error) return jsonError(error.message, 500);
      return jsonResponse(data ?? null, 200);
    }
  } catch (err) {
    logError("api/skills", err);
    return jsonError((err as any).message || "Unknown error", 500);
  }
}
