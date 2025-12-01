"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";

function UpsSuccessContent() {
  const searchParams = useSearchParams();
  const [tokenData, setTokenData] = useState<any>(null);

  useEffect(() => {
    const tokenStr = searchParams.get("token");
    if (tokenStr) {
      try {
        const parsed = JSON.parse(tokenStr);
        setTokenData(parsed);
        console.log("Full UPS Token:", parsed);
      } catch (e) {
        console.error("Failed to parse token", e);
      }
    }
  }, [searchParams]);

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif" }}>
      <h1>UPS Authentication Successful</h1>

      {tokenData ? (
        <div style={{ marginTop: "20px" }}>
          <h3>Token Response:</h3>
          <pre
            style={{
              backgroundColor: "#f5f5f5",
              padding: "15px",
              borderRadius: "5px",
              overflowX: "auto",
            }}
          >
            {JSON.stringify(tokenData, null, 2)}
          </pre>
        </div>
      ) : (
        <p>No token data found in URL.</p>
      )}

      <div style={{ marginTop: "20px" }}>
        <a href="/connect-ups" style={{ color: "#0070f3" }}>
          Start Over
        </a>
      </div>
    </div>
  );
}

export default function UpsSuccessPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <UpsSuccessContent />
    </Suspense>
  );
}
