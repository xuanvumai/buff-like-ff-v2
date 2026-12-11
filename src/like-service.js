/**
 * Adapter for an API that you own or are explicitly authorized to use.
 * No credentials are generated and no direct interaction with Garena clients
 * or private endpoints is performed by this project.
 */
export async function submitLikeRequest(uid) {
  const endpoint = process.env.LIKE_API_URL;
  const token = process.env.LIKE_API_TOKEN;

  if (!endpoint || !token) {
    return {
      accepted: false,
      message: "Yêu cầu đã được ghi nhận, nhưng chưa có API like được cấp phép. Chưa có like nào được cộng."
    };
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "authorization": `Bearer ${token}`
    },
    body: JSON.stringify({ uid }),
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) {
    throw new Error(`Like API trả về HTTP ${response.status}`);
  }

  const data = await response.json();
  return {
    accepted: Boolean(data.accepted),
    message: typeof data.message === "string" ? data.message : "API đã nhận yêu cầu."
  };
}
