import { getSupabaseAdmin } from "./_lib/supabase.js";
import { extractInitData, verifyTelegramInitData } from "./_lib/telegram.js";

function utcDateString(dateObj) {
  return dateObj.toISOString().slice(0, 10);
}

function validateRunPayload(body) {
  const score = Math.floor(Number(body?.score));
  const hotdogs = Math.floor(Number(body?.hotdogs || 0));
  const smashes = Math.floor(Number(body?.smashes || 0));
  const durationMs = Math.floor(Number(body?.durationMs || 0));

  if (
    !Number.isFinite(score) ||
    !Number.isFinite(hotdogs) ||
    !Number.isFinite(smashes) ||
    !Number.isFinite(durationMs) ||
    score < 0 ||
    hotdogs < 0 ||
    smashes < 0 ||
    durationMs < 500 ||
    durationMs > 3600000
  ) {
    const err = new Error("Invalid run telemetry payload.");
    err.statusCode = 400;
    throw err;
  }

  // Generous anti-cheat ceiling derived from game physics & scoring rates
  const durationSec = Math.max(1, durationMs / 1000);
  const maxHotdogs = Math.ceil(durationSec * 4.5 + 10);
  const maxSmashes = Math.ceil(durationSec * 3.0 + 6);
  const maxScore = Math.ceil(durationSec * 45 + hotdogs * 25 + smashes * 50 + 250);

  if (hotdogs > maxHotdogs || smashes > maxSmashes || score > maxScore) {
    const err = new Error("Run failed anti-cheat integrity check.");
    err.statusCode = 400;
    throw err;
  }

  return { score, hotdogs, smashes, durationMs };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const tgUser = verifyTelegramInitData(extractInitData(req));
    const { score, hotdogs, smashes, durationMs } = validateRunPayload(req.body);
    const supabase = getSupabaseAdmin();

    // Ensure player row exists
    let { data: player, error: fetchErr } = await supabase
      .from("players")
      .select("*")
      .eq("telegram_id", tgUser.id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;

    if (!player) {
      const { data: created, error: createErr } = await supabase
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
      if (createErr) throw createErr;
      player = created;
    }

    // Calculate daily play streak (UTC)
    const now = new Date();
    const todayStr = utcDateString(now);
    const yesterday = new Date(now.getTime() - 86400000);
    const yesterdayStr = utcDateString(yesterday);

    let nextStreak = 1;
    if (player.last_played_date === todayStr) {
      nextStreak = Math.max(1, player.current_streak || 1);
    } else if (player.last_played_date === yesterdayStr) {
      nextStreak = (player.current_streak || 0) + 1;
    }

    const isNewBest = score > (player.best_score || 0);
    const nextBestScore = Math.max(player.best_score || 0, score);
    const nextBestHotdogs = Math.max(player.best_hotdogs || 0, hotdogs);
    const nextTotalHotdogs = Number(player.total_hotdogs || 0) + hotdogs;
    const nextTotalRuns = (player.total_runs || 0) + 1;
    const nextTotalSmashes = (player.total_smashes || 0) + smashes;

    // 1. Insert run history row
    const { error: runErr } = await supabase.from("runs").insert({
      player_id: player.id,
      telegram_id: tgUser.id,
      score,
      hotdogs,
      smashes,
      duration_ms: durationMs
    });
    if (runErr) throw runErr;

    // 2. Update aggregate player stats
    const { data: updatedPlayer, error: updateErr } = await supabase
      .from("players")
      .update({
        username: tgUser.username,
        first_name: tgUser.first_name,
        last_name: tgUser.last_name,
        photo_url: tgUser.photo_url,
        best_score: nextBestScore,
        best_hotdogs: nextBestHotdogs,
        total_hotdogs: nextTotalHotdogs,
        total_runs: nextTotalRuns,
        total_smashes: nextTotalSmashes,
        current_streak: nextStreak,
        last_played_date: todayStr,
        updated_at: now.toISOString()
      })
      .eq("telegram_id", tgUser.id)
      .select("*")
      .single();

    if (updateErr) throw updateErr;

    // 3. Fetch updated ranks
    const { data: rankRows } = await supabase.rpc("get_player_ranks", {
      p_telegram_id: tgUser.id
    });
    const ranks = Array.isArray(rankRows) && rankRows[0] ? rankRows[0] : null;

    return res.status(200).json({
      ok: true,
      isNewBest,
      player: {
        telegram_id: updatedPlayer.telegram_id,
        username: updatedPlayer.username,
        first_name: updatedPlayer.first_name,
        photo_url: updatedPlayer.photo_url,
        best_score: updatedPlayer.best_score,
        best_hotdogs: updatedPlayer.best_hotdogs,
        total_hotdogs: Number(updatedPlayer.total_hotdogs),
        total_runs: updatedPlayer.total_runs,
        total_smashes: updatedPlayer.total_smashes,
        current_streak: updatedPlayer.current_streak,
        all_time_rank: ranks ? Number(ranks.all_time_rank) : null,
        hotdogs_rank: ranks ? Number(ranks.hotdogs_rank) : null,
        total_players: ranks ? Number(ranks.total_players) : null
      }
    });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: err.message || "Failed to save score" });
  }
}
