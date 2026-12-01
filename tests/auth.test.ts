import { describe, it, expect, afterEach } from "vitest";
import {
  getOAuthRedirectUrl,
  parseOAuthUrlParams,
  getOAuthErrorMessage,
} from "../src/lib/authUtils";
import {
  AUTH_COOKIE_NAME,
  readAuthToken,
  serializeAuthCookie,
  serializeClearAuthCookie,
  writeAuthCookie,
  clearAuthCookie,
} from "../src/lib/sessionCookie";

describe("OAuth Utilities (lib/authUtils.ts)", () => {
  describe("getOAuthRedirectUrl", () => {
    it("strips query parameters and hash fragments", () => {
      const url = "http://localhost:4321/templates?sort=popular#section2";
      expect(getOAuthRedirectUrl(url)).toBe("http://localhost:4321/templates");
    });

    it("works with root path", () => {
      const url = "https://realmememaker.com/?code=123";
      expect(getOAuthRedirectUrl(url)).toBe("https://realmememaker.com/");
    });

    it("handles plain URL without query or hash", () => {
      const url = "http://localhost:4321/edit";
      expect(getOAuthRedirectUrl(url)).toBe("http://localhost:4321/edit");
    });
  });

  describe("parseOAuthUrlParams", () => {
    it("detects error in query parameters", () => {
      const url =
        "http://localhost:4321/?error=access_denied&error_code=403&error_description=User+denied+access";
      const result = parseOAuthUrlParams(url);

      expect(result.hasAuthParams).toBe(true);
      expect(result.error).toBe("access_denied");
      expect(result.errorCode).toBe("403");
      expect(result.errorDescription).toBe("User denied access");
      expect(result.cleanUrl).toBe("http://localhost:4321/");
    });

    it("detects code in query parameters and produces cleanUrl", () => {
      const url = "http://localhost:4321/?code=abcdef-123456";
      const result = parseOAuthUrlParams(url);

      expect(result.hasAuthParams).toBe(true);
      expect(result.code).toBe("abcdef-123456");
      expect(result.cleanUrl).toBe("http://localhost:4321/");
    });

    it("preserves non-auth query parameters in cleanUrl", () => {
      const url =
        "http://localhost:4321/templates?template=drake&error=access_denied&page=2";
      const result = parseOAuthUrlParams(url);

      expect(result.hasAuthParams).toBe(true);
      expect(result.error).toBe("access_denied");
      expect(result.cleanUrl).toBe(
        "http://localhost:4321/templates?template=drake&page=2"
      );
    });

    it("detects error in hash fragments (implicit flow fallback)", () => {
      const url =
        "http://localhost:4321/#error=unauthorized_client&error_description=App+unauthorized";
      const result = parseOAuthUrlParams(url);

      expect(result.hasAuthParams).toBe(true);
      expect(result.error).toBe("unauthorized_client");
      expect(result.errorDescription).toBe("App unauthorized");
      expect(result.cleanUrl).toBe("http://localhost:4321/");
    });

    it("returns hasAuthParams: false for clean URLs", () => {
      const url = "http://localhost:4321/templates?category=trending";
      const result = parseOAuthUrlParams(url);

      expect(result.hasAuthParams).toBe(false);
      expect(result.error).toBeUndefined();
      expect(result.cleanUrl).toBe(url);
    });
  });

  describe("getOAuthErrorMessage", () => {
    it("provides helpful message for access_denied", () => {
      const msg = getOAuthErrorMessage("access_denied");
      expect(msg).toContain("Google sign-in was canceled or access was denied");
      expect(msg).toContain("Testing mode");
    });

    it("provides helpful message for unauthorized_client", () => {
      const msg = getOAuthErrorMessage("unauthorized_client");
      expect(msg).toContain("not authorized for Google sign-in");
    });

    it("uses description if provided and no specific code matched", () => {
      const msg = getOAuthErrorMessage(
        "custom_error",
        "Something specific happened"
      );
      expect(msg).toBe("Something specific happened");
    });

    it("returns default message when no error given", () => {
      const msg = getOAuthErrorMessage();
      expect(msg).toBe("Sign in with Google could not be completed.");
    });
  });
});

describe("Admin session cookie (lib/sessionCookie.ts)", () => {
  const accessToken =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhZG1pbi0xIn0.c2lnbmF0dXJl";

  describe("readAuthToken", () => {
    it("extracts the token from a Cookie header that contains other cookies", () => {
      const header = `theme=dark; ${AUTH_COOKIE_NAME}=${accessToken}; sb-ref-auth-token=abc`;
      expect(readAuthToken(header)).toBe(accessToken);
    });

    it("decodes a URL-encoded token value", () => {
      const encoded = `${AUTH_COOKIE_NAME}=${encodeURIComponent(accessToken)}`;
      expect(readAuthToken(encoded)).toBe(accessToken);
    });

    it("returns null when the cookie is absent or the header is empty", () => {
      expect(readAuthToken(null)).toBeNull();
      expect(readAuthToken(undefined)).toBeNull();
      expect(readAuthToken("")).toBeNull();
      expect(readAuthToken("theme=dark; session=abc")).toBeNull();
    });

    it("rejects values that are not well-formed JWTs", () => {
      expect(readAuthToken(`${AUTH_COOKIE_NAME}=not-a-jwt`)).toBeNull();
      expect(readAuthToken(`${AUTH_COOKIE_NAME}==`)).toBeNull();
      expect(readAuthToken(`${AUTH_COOKIE_NAME}=a..b`)).toBeNull();
    });
  });

  describe("serializeAuthCookie", () => {
    it("produces an origin-scoped cookie with an expiry", () => {
      const cookie = serializeAuthCookie(accessToken, 900);
      expect(cookie).toContain(`${AUTH_COOKIE_NAME}=${encodeURIComponent(accessToken)}`);
      expect(cookie).toContain("Path=/");
      expect(cookie).toContain("Max-Age=900");
      expect(cookie).toContain("SameSite=Lax");
      expect(cookie).not.toContain("Secure");
    });

    it("adds Secure when requested", () => {
      expect(serializeAuthCookie(accessToken, 60, true)).toContain("Secure");
    });

    it("expires immediately when clearing", () => {
      expect(serializeClearAuthCookie()).toContain("Max-Age=0");
      expect(serializeClearAuthCookie()).toContain("Path=/");
    });
  });

  describe("writeAuthCookie / clearAuthCookie", () => {
    afterEach(() => clearAuthCookie());

    it("round-trips the token through document.cookie", () => {
      expect(writeAuthCookie(accessToken, 60)).toBe(true);
      expect(readAuthToken(document.cookie)).toBe(accessToken);
    });

    it("clears the token so the server guard sees no session", () => {
      writeAuthCookie(accessToken, 60);
      clearAuthCookie();
      expect(readAuthToken(document.cookie)).toBeNull();
    });

    it("refuses to write an empty token", () => {
      expect(writeAuthCookie("", 60)).toBe(false);
    });
  });
});
