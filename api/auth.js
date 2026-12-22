import { getSupabaseAdmin } from "./_lib/supabase.js";
import { extractInitData, verifyTelegramInitData } from "./_lib/telegram.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const tgUser = verifyTelegramInitData(extractInitData(req));
    const supabase = getSupabaseAdmin();

    // Upsert player profile while keeping existing scores/stats intact
    const { data: existing, error: fetchErr } = await supabase
      .from("players")
      .select("*")
      .eq("telegram_id", tgUser.id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;

    let player;
    if (!existing) {
      const { data: inserted, error: insertErr } = await supabase
        .from("players")
        .insert({
          telegram_id: tgUser.id,
          username: tgUser.username,
          first_name: tgUser.first_name,
          last_name: tgUser.last_name,
          photo_url: tgUser.photo_url
        })
        .select("*")
        .single();
      if (insertErr) throw insertErr;
      player = inserted;
    } else {
      const { data: updated, error: updateErr } = await supabase
        .from("players")
        .update({
          username: tgUser.username,
          first_name: tgUser.first_name,
          last_name: tgUser.last_name,
          photo_url: tgUser.photo_url,
          updated_at: new Date().toISOString()
        })
        .eq("telegram_id", tgUser.id)
        .select("*")
        .single();
      if (updateErr) throw updateErr;
      player = updated;
    }

    const { data: rankRows } = await supabase.rpc("get_player_ranks", {
      p_telegram_id: tgUser.id
    });
    const ranks = Array.isArray(rankRows) && rankRows[0] ? rankRows[0] : null;

    return res.status(200).json({
      ok: true,
      appUrl: process.env.TELEGRAM_APP_URL || "",
      player: {
        telegram_id: player.telegram_id,
        username: player.username,
        first_name: player.first_name,
        photo_url: player.photo_url,
        best_score: player.best_score,
        best_hotdogs: player.best_hotdogs,
        total_hotdogs: Number(player.total_hotdogs),
        total_runs: player.total_runs,
        total_smashes: player.total_smashes,
        current_streak: player.current_streak,
        all_time_rank: ranks ? Number(ranks.all_time_rank) : null,
        hotdogs_rank: ranks ? Number(ranks.hotdogs_rank) : null,
        total_players: ranks ? Number(ranks.total_players) : null
      }
    });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: err.message || "Authentication failed" });
  }
}
