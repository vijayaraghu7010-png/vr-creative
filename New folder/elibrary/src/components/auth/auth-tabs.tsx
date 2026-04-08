"use client";

import { useActionState, useState } from "react";
import { motion } from "framer-motion";
import { LoaderCircle, LogIn, UserPlus } from "lucide-react";
import {
  signInWithApple,
  signInWithGoogle,
  signInWithPassword,
  signUpWithPassword,
} from "@/app/actions/auth";
import { type AuthActionState } from "@/lib/types";

type AuthTabsProps = {
  initialState?: AuthActionState;
};

const defaultState: AuthActionState = {};

export function AuthTabs({ initialState = defaultState }: AuthTabsProps) {
  const [activeTab, setActiveTab] = useState<"login" | "signup">("login");
  const [loginState, loginAction, loginPending] = useActionState(
    signInWithPassword,
    initialState,
  );
  const [signupState, signupAction, signupPending] = useActionState(
    signUpWithPassword,
    initialState,
  );

  const currentState = activeTab === "login" ? loginState : signupState;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: "easeOut" }}
      className="rounded-[2rem] border border-slate-200/80 bg-white/72 p-6 shadow-[0_25px_80px_-38px_rgba(15,23,42,0.55)] backdrop-blur-xl dark:border-white/10 dark:bg-white/8 sm:p-8"
    >
      <div className="rounded-full bg-slate-200/80 p-1 dark:bg-white/10">
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            className={`rounded-full px-4 py-3 text-sm font-semibold transition ${
              activeTab === "login"
                ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                : "text-slate-600 dark:text-slate-300"
            }`}
            onClick={() => setActiveTab("login")}
          >
            Sign in
          </button>
          <button
            type="button"
            className={`rounded-full px-4 py-3 text-sm font-semibold transition ${
              activeTab === "signup"
                ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                : "text-slate-600 dark:text-slate-300"
            }`}
            onClick={() => setActiveTab("signup")}
          >
            Create account
          </button>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        {activeTab === "login" ? (
          <form action={loginAction} className="space-y-4">
            <Field
              label="Email or username"
              name="identifier"
              type="text"
              placeholder="you@example.com or VR"
            />
            <Field label="Password" name="password" type="password" placeholder="••••••••" />
            <SubmitButton
              pending={loginPending}
              icon={LogIn}
              idleText="Sign in"
              busyText="Signing in"
            />
          </form>
        ) : (
          <form action={signupAction} className="space-y-4">
            <Field label="Email" name="email" type="email" placeholder="reader@example.com" />
            <Field label="Username" name="username" type="text" placeholder="booklover" />
            <Field
              label="Password"
              name="password"
              type="password"
              placeholder="At least 8 characters"
            />
            <SubmitButton
              pending={signupPending}
              icon={UserPlus}
              idleText="Create account"
              busyText="Creating account"
            />
          </form>
        )}

        {currentState.error ? (
          <p className="rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
            {currentState.error}
          </p>
        ) : null}

        {currentState.success ? (
          <p className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-200">
            {currentState.success}
          </p>
        ) : null}

        <div className="flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-slate-400">
          <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
          <span>OAuth</span>
          <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <form action={signInWithGoogle}>
            <button className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-medium text-slate-900 transition hover:-translate-y-0.5 hover:shadow-lg dark:border-white/10 dark:bg-white/10 dark:text-white">
              Continue with Google
            </button>
          </form>
          <form action={signInWithApple}>
            <button className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 font-medium text-slate-900 transition hover:-translate-y-0.5 hover:shadow-lg dark:border-white/10 dark:bg-white/10 dark:text-white">
              Continue with Apple
            </button>
          </form>
        </div>
      </div>
    </motion.div>
  );
}

type FieldProps = {
  label: string;
  name: string;
  type: string;
  placeholder: string;
};

function Field({ label, name, type, placeholder }: FieldProps) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>
      <input
        type={type}
        name={name}
        required
        placeholder={placeholder}
        className="w-full rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15 dark:border-white/10 dark:bg-slate-950/40 dark:text-white"
      />
    </label>
  );
}

type SubmitButtonProps = {
  pending: boolean;
  idleText: string;
  busyText: string;
  icon: React.ComponentType<{ className?: string }>;
};

function SubmitButton({
  pending,
  idleText,
  busyText,
  icon: Icon,
}: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
    >
      {pending ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Icon className="h-5 w-5" />}
      {pending ? busyText : idleText}
    </button>
  );
}
