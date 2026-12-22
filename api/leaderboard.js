import { getSupabaseAdmin } from "./_lib/supabase.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const supabase = getSupabaseAdmin();
    const scope = String(req.query.scope || "all_time");
    const limit = Math.max(5, Math.min(100, Number(req.query.limit || 50)));
    const telegramId = req.query.telegramId ? Number(req.query.telegramId) : null;

    let entries = [];

    if (scope === "weekly") {
      const { data, error } = await supabase.rpc("get_weekly_leaderboard", {
        p_limit: limit
      });
      if (error) throw error;
      entries = (data || []).map((row, idx) => ({
        rank: idx + 1,
        telegram_id: Number(row.telegram_id),
        username: row.username,
        first_name: row.first_name,
        photo_url: row.photo_url,
        primary_value: Number(row.score),
        secondary_value: Number(row.hotdogs),
        total_runs: Number(row.total_runs)
      }));
    } else if (scope === "hotdogs") {
      const { data, error } = await supabase
        .from("players")
        .select("telegram_id, username, first_name, photo_url, total_hotdogs, best_score, total_runs")
        .gt("total_hotdogs", 0)
        .order("total_hotdogs", { ascending: false })
        .order("best_score", { ascending: false })
        .limit(limit);
      if (error) throw error;
      entries = (data || []).map((row, idx) => ({
        rank: idx + 1,
        telegram_id: Number(row.telegram_id),
        username: row.username,
        first_name: row.first_name,
        photo_url: row.photo_url,
        primary_value: Number(row.total_hotdogs),
        secondary_value: Number(row.best_score),
        total_runs: Number(row.total_runs)
      }));
    } else {
      // all_time
      const { data, error } = await supabase
        .from("players")
        .select("telegram_id, username, first_name, photo_url, best_score, total_hotdogs, total_runs")
        .gt("best_score", 0)
        .order("best_score", { ascending: false })
        .order("updated_at", { ascending: true })
        .limit(limit);
      if (error) throw error;
      entries = (data || []).map((row, idx) => ({
        rank: idx + 1,
        telegram_id: Number(row.telegram_id),
        username: row.username,
        first_name: row.first_name,
        photo_url: row.photo_url,
        primary_value: Number(row.best_score),
        secondary_value: Number(row.total_hotdogs),
        total_runs: Number(row.total_runs)
      }));
    }

    let me = null;
    if (telegramId && Number.isFinite(telegramId)) {
      const [{ data: playerRow }, { data: rankRows }] = await Promise.all([
        supabase
          .from("players")
          .select("telegram_id, username, first_name, photo_url, best_score, total_hotdogs, total_runs")
          .eq("telegram_id", telegramId)
          .maybeSingle(),
        supabase.rpc("get_player_ranks", { p_telegram_id: telegramId })
      ]);

      const ranks = Array.isArray(rankRows) && rankRows[0] ? rankRows[0] : null;
      if (playerRow) {
        const weeklyMatch = scope === "weekly" ? entries.find((e) => e.telegram_id === telegramId) : null;
        me = {
          telegram_id: Number(playerRow.telegram_id),
          username: playerRow.username,
          first_name: playerRow.first_name,
          photo_url: playerRow.photo_url,
          rank:
            scope === "hotdogs"
              ? ranks ? Number(ranks.hotdogs_rank) : null
              : scope === "weekly"
                ? weeklyMatch ? weeklyMatch.rank : null
                : ranks ? Number(ranks.all_time_rank) : null,
          primary_value:
            scope === "hotdogs"
              ? Number(playerRow.total_hotdogs)
              : scope === "weekly"
                ? weeklyMatch ? weeklyMatch.primary_value : 0
                : Number(playerRow.best_score),
          secondary_value:
            scope === "hotdogs" ? Number(playerRow.best_score) : Number(playerRow.total_hotdogs),
          total_players: ranks ? Number(ranks.total_players) : entries.length
        };
      }
    }

    return res.status(200).json({
      ok: true,
      scope,
      entries,
      me
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to load leaderboard" });
  }
}
