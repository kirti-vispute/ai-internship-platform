"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { apiRequest } from "@/lib/api-client";
import { resolvePostLoginRedirect } from "@/lib/auth-routes";
import { setAuthSession, type AdminRole, type AuthRole } from "@/lib/session";
import { validateEmail } from "@/lib/validation";
import { PORTAL_LINK } from "@/components/auth/role-auth-form";

export function AdminAuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const validate = useCallback((): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!validateEmail(loginData.email)) nextErrors.email = "Enter a valid email";
    if (!loginData.password) nextErrors.password = "Password is required";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, [loginData.email, loginData.password]);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!validate()) return;

      try {
        setIsLoading(true);
        setFeedback(null);

        const response = await apiRequest<{
          message: string;
          token: string;
          refreshToken?: string;
          role: AuthRole;
          adminRole?: AdminRole | null;
          permissions?: string[];
        }>("/api/auth/admin/login", {
          method: "POST",
          body: JSON.stringify(loginData)
        });

        setAuthSession(response.role, response.token, {
          refreshToken: response.refreshToken,
          adminRole: response.adminRole || null,
          permissions: response.permissions || [],
          email: loginData.email.trim().toLowerCase()
        });
        setFeedback({ type: "success", message: response.message });
        router.push(resolvePostLoginRedirect("admin", searchParams.get("next")));
      } catch (error) {
        setFeedback({ type: "error", message: (error as Error).message });
      } finally {
        setIsLoading(false);
      }
    },
    [loginData, router, searchParams, validate]
  );

  return (
    <div>
      <h1 className="text-[1.75rem] font-medium leading-tight tracking-[-0.03em] text-[var(--ds-text)] sm:text-[2rem]">
        Admin Console
      </h1>
      <p className="mb-6 mt-2 text-[0.95rem] text-[var(--ds-text-secondary)]">Secure access for platform administrators.</p>

      {feedback && <Alert type={feedback.type} message={feedback.message} />}

      <form className="space-y-4" onSubmit={handleSubmit}>
        <Input
          label="Admin Email"
          type="email"
          placeholder="admin@internai.com"
          value={loginData.email}
          onChange={(event) => setLoginData((prev) => ({ ...prev, email: event.target.value }))}
          error={errors.email}
        />
        <Input
          label="Password"
          type={showPassword ? "text" : "password"}
          placeholder="Enter your password"
          value={loginData.password}
          onChange={(event) => setLoginData((prev) => ({ ...prev, password: event.target.value }))}
          error={errors.password}
        />
        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            data-cursor="button"
            aria-pressed={showPassword}
            className="font-medium text-[var(--ds-primary-text)] hover:text-[var(--ds-primary-hover)]"
            onClick={() => setShowPassword((prev) => !prev)}
          >
            {showPassword ? "Hide Password" : "Show Password"}
          </button>
        </div>
        <Button type="submit" size="lg" className="w-full !rounded-full" disabled={isLoading}>
          {isLoading ? (
            <span className="inline-flex items-center gap-2">
              <LoadingSpinner /> Signing in
            </span>
          ) : (
            "Sign in to Admin Console"
          )}
        </Button>
      </form>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-sm">
        <p className="text-[var(--ds-muted)]">Not an admin?</p>
        <div className="flex gap-x-5">
          <Link href="/auth/intern" className={PORTAL_LINK} data-cursor="link">
            Intern login
          </Link>
          <Link href="/auth/company" className={PORTAL_LINK} data-cursor="link">
            Company login
          </Link>
        </div>
      </div>
    </div>
  );
}
