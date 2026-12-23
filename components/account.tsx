"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Brand } from "./brand";
import { Button } from "./ui/button";
import { Field } from "./invoice";
import { db } from "@/lib/db";
export function Account({ mode }: { mode: string }) {
  const router = useRouter();
  const [message, setMessage] = useState(""),
    [plan, setPlan] = useState("Free");
  useEffect(() => {
    setPlan(
      new URLSearchParams(location.search).get("plan") === "Pro"
        ? "Pro"
        : "Free",
    );
  }, []);
  const signup = mode === "signup",
    forgot = mode === "forgot-password",
    reset = mode === "reset-password";
  const schema = z.object({
    email: reset ? z.string() : z.email("Enter a valid email address."),
    password: forgot
      ? z.string()
      : z.string().min(8, "Use at least 8 characters."),
    name: signup ? z.string().trim().min(1, "Enter your name.") : z.string(),
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", name: "" },
  });
  const title = signup
    ? "Create your account"
    : forgot
      ? "Reset your password"
      : reset
        ? "Set a new password"
        : "Welcome back";
  return (
    <main className="auth">
      <Brand />
      <form
        className="panel"
        onSubmit={handleSubmit(async (v) => {
          setMessage("");
          try {
            if (!db)
              throw Error(
                "Connect Supabase to enable accounts. The sample workspace is available below.",
              );
            if (signup) {
              const r = await db.auth.signUp({
                email: v.email,
                password: v.password,
                options: {
                  data: { full_name: v.name, plan },
                  emailRedirectTo: location.origin + "/dashboard",
                },
              });
              if (r.error) throw r.error;
              if (!r.data.session) {
                setMessage("Check your email to confirm your account.");
                return;
              }
            } else if (forgot) {
              const r = await db.auth.resetPasswordForEmail(v.email, {
                redirectTo: location.origin + "/reset-password",
              });
              if (r.error) throw r.error;
              setMessage("Check your email for the reset link.");
              return;
            } else if (reset) {
              const r = await db.auth.updateUser({ password: v.password });
              if (r.error) throw r.error;
            } else {
              const r = await db.auth.signInWithPassword({
                email: v.email,
                password: v.password,
              });
              if (r.error) throw r.error;
            }
            router.push("/dashboard");
          } catch (e) {
            setMessage((e as Error).message);
          }
        })}
      >
        <h1>{title}</h1>
        {signup && <p>{plan} plan · No payment required</p>}
        {signup && (
          <Field label="Full name">
            <input autoComplete="name" {...register("name")} />
          </Field>
        )}
        {!reset && (
          <Field label="Email address">
            <input autoComplete="email" type="email" {...register("email")} />
          </Field>
        )}
        {!forgot && (
          <Field label="Password">
            <input
              autoComplete={
                signup || reset ? "new-password" : "current-password"
              }
              type="password"
              {...register("password")}
            />
          </Field>
        )}
        {Object.values(errors).map((e) => (
          <p role="alert" key={e.message}>
            {e.message}
          </p>
        ))}
        <Button disabled={isSubmitting}>
          {isSubmitting
            ? "Please wait…"
            : signup
              ? "Sign up"
              : forgot
                ? "Send reset link"
                : reset
                  ? "Save password"
                  : "Log in"}
        </Button>
        <p role="status">{message}</p>
        <div className="auth-links">
          <Link href={signup || forgot ? "/login" : "/signup"}>
            {signup || forgot ? "Log in" : "Create an account"}
          </Link>
          {mode === "login" && (
            <Link href="/forgot-password">Forgot password?</Link>
          )}
        </div>
      </form>
      <Link href="/dashboard">Explore the sample workspace →</Link>
    </main>
  );
}
