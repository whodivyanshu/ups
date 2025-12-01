'use server';

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { generateCodeVerifier, generateCodeChallenge, generateState } from '@/lib/pkce';

export async function startUpsFlow() {
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallenge(codeVerifier);
  const state = generateState();

  const cookieStore = await cookies();
  
  cookieStore.set('ups_code_verifier', codeVerifier, { 
    httpOnly: true, 
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 10 
  });
  
  cookieStore.set('ups_state', state, { 
    httpOnly: true, 
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 10 
  });

  const clientId = process.env.UPS_CLIENT_ID;
  const redirectUri = 'http://localhost:3000'; 
  
  if (!clientId) {
    throw new Error('UPS_CLIENT_ID is not defined');
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',

  });

  redirect(`https://wwwcie.ups.com/security/v1/oauth/authorize?${params.toString()}`);
}

export async function exchangeTokenPKCE(formData: FormData) {
  const code = formData.get('code') as string;
  if (!code) {
    throw new Error('Missing code');
  }

  const cookieStore = await cookies();
  const codeVerifier = cookieStore.get('ups_code_verifier')?.value;
  

  const clientId = process.env.UPS_CLIENT_ID;
  const clientSecret = process.env.UPS_CLIENT_SECRET || "";
  const redirectUri = "http://localhost:3000";

  if (!clientId) {
    throw new Error('UPS_CLIENT_ID not configured');
  }

  console.log("Attempting Manual PKCE Exchange with:", { code, codeVerifier });

  try {
    const bodyParams = new URLSearchParams({
      grant_type: "authorization_code",
      code: code,
      redirect_uri: redirectUri,
      client_id: clientId,
    });

    if (codeVerifier) {
      bodyParams.append('code_verifier', codeVerifier);
    }

    const authHeader = `Basic ${Buffer.from(
      `${clientId}:${clientSecret}`
    ).toString("base64")}`;

    console.log("Sending Manual PKCE Request:", {
      url: "https://wwwcie.ups.com/security/v1/oauth/token",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: "Basic [MASKED]",
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
      body: bodyParams.toString(),
      clientIdLength: clientId.length,
      clientSecretLength: clientSecret.length,
      authHeaderPreview: authHeader.substring(0, 10) + "...",
    });

    const tokenResponse = await fetch(
      "https://wwwcie.ups.com/security/v1/oauth/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: authHeader,
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
        body: bodyParams,
      }
    );

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error("Manual PKCE Token Error:", errorText);
   
      throw new Error(`Token exchange failed: ${errorText}`);
    }

    const tokenData = await tokenResponse.json();
    
    const successUrl = new URL("/ups-success", "http://localhost:3000");
    successUrl.searchParams.set("token", JSON.stringify(tokenData));
    
    redirect(successUrl.pathname + successUrl.search);
  } catch (error) {
    console.error("Manual Exchange Error:", error);
    if (error instanceof Error && error.message === "NEXT_REDIRECT") {
      throw error;
    }
    throw error; 
  }
}
