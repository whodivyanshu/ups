import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { startUpsFlow, exchangeTokenPKCE } from "./actions";
import { generateCodeChallenge } from "@/lib/pkce";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const code = params.code;
  const state = params.state;

  // Handle Callback
  if (code) {
    if (typeof code !== "string") {
      return <div>Error: Invalid parameters</div>;
    }

    const clientId = process.env.UPS_CLIENT_ID;
    const clientSecret = process.env.UPS_CLIENT_SECRET || ""; // Handle optional secret
    const redirectUri = "http://localhost:3000";

    if (!clientId) {
      return <div>Error: UPS_CLIENT_ID not configured</div>;
    }

    try {
      const tokenResponse = await fetch(
        "https://wwwcie.ups.com/security/v1/oauth/token",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Authorization: `Basic ${Buffer.from(
              `${clientId}:${clientSecret}`
            ).toString("base64")}`,
          },
          body: new URLSearchParams({
            grant_type: "authorization_code",
            code: code,
            redirect_uri: redirectUri,
            client_id: clientId,
          }),
        }
      );

      if (!tokenResponse.ok) {
        const errorText = await tokenResponse.text();
        console.error("UPS Token Error:", errorText);
        return (
          <div style={{ padding: "2rem" }}>
            <h1>Error exchanging token</h1>
            <pre>{errorText}</pre>
            <form action={exchangeTokenPKCE} style={{ marginTop: "20px" }}>
              <input type="hidden" name="code" value={code} />
              <button
                type="submit"
                style={{
                  padding: "10px 20px",
                  fontSize: "16px",
                  cursor: "pointer",
                  backgroundColor: "#0070f3",
                  color: "white",
                  border: "none",
                  borderRadius: "5px",
                }}
              >
                Retry with PKCE (Manual)
              </button>
            </form>
          </div>
        );
      }

      const tokenData = await tokenResponse.json();

      const successUrl = new URL("/ups-success", "http://localhost:3000");
      successUrl.searchParams.set("token", JSON.stringify(tokenData));

      redirect(successUrl.pathname + successUrl.search);
    } catch (error) {
      console.error("Token exchange error:", error);
      if (error instanceof Error && error.message === "NEXT_REDIRECT") {
        throw error;
      }
      return (
        <div style={{ padding: "2rem" }}>
          <h1>Error: Internal server error during token exchange</h1>
          <form action={exchangeTokenPKCE} style={{ marginTop: "20px" }}>
            <input type="hidden" name="code" value={code} />
            <button
              type="submit"
              style={{
                padding: "10px 20px",
                fontSize: "16px",
                cursor: "pointer",
                backgroundColor: "#0070f3",
                color: "white",
                border: "none",
                borderRadius: "5px",
              }}
            >
              Retry with PKCE (Manual)
            </button>
          </form>
        </div>
      );
    }
  }

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif" }}>
      <h1>UPS OAuth Flow</h1>
      <p>Click below to start the UPS OAuth process.</p>
      <form action={startUpsFlow}>
        <button
          type="submit"
          style={{
            padding: "10px 20px",
            fontSize: "16px",
            cursor: "pointer",
            backgroundColor: "#0070f3",
            color: "white",
            border: "none",
            borderRadius: "5px",
            marginTop: "20px",
          }}
        >
          Connect UPS
        </button>
      </form>
    </div>
  );
}
