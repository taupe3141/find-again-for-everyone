import { useNavigate } from "@tanstack/react-router";
import { GraduationCap, School } from "lucide-react";
import { useState } from "react";
import kaeru from "@/assets/kaeru.png";
import { Tx, useApp } from "@/lib/app-state";
import { CLASSROOMS } from "@/lib/classrooms";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const TEACHER_PIN = "1234";

export function LoginScreen() {
  const navigate = useNavigate();
  const { login, ts } = useApp();
  const [role, setRole] = useState<Role>("student");
  const [cls, setCls] = useState("1-1");
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState(false);
  const teacher = role === "teacher";
  const ok = name.trim().length > 0 && (!teacher || pin.length > 0);
  const input =
    "w-full rounded-xl border border-input bg-card px-3 py-2 text-base text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary-soft">
          <img src={kaeru} alt="" className="size-10 object-contain" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-ink">
            <Tx k="login_title" />
          </h1>
          <p className="text-sm text-muted-foreground">
            <Tx k="login_desc" />
          </p>
        </div>
      </div>
      <form
        className="card-soft space-y-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          if (teacher && pin !== TEACHER_PIN) return setErr(true);
          login({ role, name: name.trim(), cls: teacher ? ts("login_teacher") : cls });
          // 先生なら台帳画面へ、生徒ならトップへ遷移
          if (teacher) {
            void navigate({ to: "/staff" });
          } else {
            void navigate({ to: "/" });
          }
        }}
      >
        <div role="radiogroup" aria-label={ts("login_title")} className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
          {(["student", "teacher"] as const).map((r) => {
            const Icon = r === "student" ? GraduationCap : School;
            return (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={role === r}
                onClick={() => setRole(r)}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl py-2.5 font-bold transition-all",
                  role === r ? "bg-card text-primary shadow-soft" : "text-muted-foreground"
                )}
              >
                <Icon className="size-5" aria-hidden />{" "}
                <Tx k={r === "student" ? "login_student" : "login_teacher"} />
              </button>
            );
          })}
        </div>
        {!teacher && (
          <div>
            <p className="mb-1.5 text-sm font-bold text-ink">
              <Tx k="login_class" />
            </p>
            <div className="grid grid-cols-7 gap-1.5">
              {CLASSROOMS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={cls === c}
                  onClick={() => setCls(c)}
                  className={cn(
                    "rounded-lg border py-2 text-sm font-bold transition-all",
                    cls === c
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-ink hover:bg-muted"
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}
        <div>
          <label htmlFor="login-name" className="mb-1.5 block text-sm font-bold text-ink">
            <Tx k="login_name" />
          </label>
          <input
            id="login-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={20}
            placeholder={ts("login_namePh")}
            className={input}
          />
        </div>
        {teacher && (
          <div>
            <label htmlFor="login-pin" className="mb-1.5 block text-sm font-bold text-ink">
              <Tx k="login_pin" />
            </label>
            <input
              id="login-pin"
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setErr(false);
              }}
              className={input}
            />
            <p className={cn("mt-1 text-xs", err ? "font-bold text-destructive" : "text-muted-foreground")}>
              <Tx k={err ? "login_pinWrong" : "login_pinHint"} />
            </p>
          </div>
        )}
        <button
          type="submit"
          disabled={!ok}
          className="w-full rounded-full bg-primary py-3 text-lg font-bold text-primary-foreground disabled:opacity-40 shadow-soft"
        >
          <Tx k="login_go" />
        </button>
      </form>
    </div>
  );
}