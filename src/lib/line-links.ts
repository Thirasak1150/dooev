export function getLineConfigPublic() {
  const liffId = process.env.NEXT_PUBLIC_LIFF_ID?.trim() || "";
  const lineOaUrl = process.env.NEXT_PUBLIC_LINE_OA_URL?.trim() || "";
  const lineOaId = process.env.NEXT_PUBLIC_LINE_OA_ID?.trim() || "";

  const liffUrl = liffId ? `https://liff.line.me/${liffId}` : null;
  const oaUrl =
    lineOaUrl ||
    (lineOaId
      ? `https://line.me/R/ti/p/${encodeURIComponent(
          lineOaId.startsWith("@") ? lineOaId : `@${lineOaId}`
        )}`
      : null);

  const primaryLineUrl = liffUrl || oaUrl;

  return {
    liffId,
    liffUrl,
    oaUrl,
    lineOaId: lineOaId || null,
    primaryLineUrl,
    isConfigured: Boolean(primaryLineUrl),
  };
}
