import { doc, serverTimestamp, setDoc } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

export function levelForXp(value) {
  const xp = Math.max(0, Math.floor(Number(value) || 0));
  const completedLevels = Math.max(0, Math.floor((-75 + Math.sqrt(5625 + 100 * xp)) / 50));
  return completedLevels + 1;
}

export async function syncLeaderboardEntry(db, user, profileData) {
  if (!user?.uid || !profileData?.nick) return;
  const xp = Math.max(0, Math.floor(Number(profileData.xp) || 0));
  const favoriteGameIds = [...new Set(Array.isArray(profileData.favoriteGameIds)
    ? profileData.favoriteGameIds.filter((gameId) => typeof gameId === "string")
    : [])].slice(0, 3);
  await setDoc(doc(db, "leaderboard", user.uid), {
    nick: profileData.nick,
    photoURL: user.photoURL || "",
    xp,
    favoriteGameIds,
    updatedAt: serverTimestamp()
  });
}
