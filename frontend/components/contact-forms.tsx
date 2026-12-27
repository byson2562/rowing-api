"use client";

import { FormEvent, ReactNode, useState } from "react";

import Button from "./ui/Button";
import {
  lpContactActions,
  lpContactForm,
  lpContactGrid,
  lpContactInput,
  lpContactLabel,
  lpContactRequired,
  lpContactSelect,
  lpContactTextarea
} from "./lp/lp-classes";

// Formspree のフォームID。未設定のあいだは mailto にフォールバックする。
const FORMSPREE_ID = process.env.NEXT_PUBLIC_FORMSPREE_ID ?? "";
const FALLBACK_TO = "takumi.nakamura.by@gmail.com";

type SubmitState = "idle" | "sending" | "sent" | "error";

async function postToFormspree(payload: Record<string, string>): Promise<void> {
  const response = await fetch(`https://formspree.io/f/${FORMSPREE_ID}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error(`formspree ${response.status}`);
}

function openMailFallback(subject: string, lines: string[]): void {
  const body = ["レガッタナビ運営者様", "", ...lines].join("\n");
  window.location.href = `mailto:${FALLBACK_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// 空欄はブラウザ標準の案内(required)に任せ、標準では通ってしまう空白だけの入力をここで止める
function reportBlank(form: HTMLFormElement): boolean {
  const blank = [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input[required], textarea[required]")].find(
    (field) => field.value.trim() === ""
  );
  if (!blank) return false;
  blank.setCustomValidity("入力してください。");
  blank.reportValidity();
  blank.addEventListener("input", () => blank.setCustomValidity(""), { once: true });
  return true;
}

export function RequiredLabel({ children }: { children: ReactNode }) {
  return (
    <span>
      {children}
      <span className={lpContactRequired}>必須</span>
    </span>
  );
}

export function SentMessage({ children }: { children: ReactNode }) {
  return (
    <p
      className="mt-4 mb-0 border-t border-rn-border pt-4 text-[14px] leading-[1.7] text-rn-text"
      role="status"
    >
      {children}
    </p>
  );
}

export function ErrorMessage() {
  return (
    <p className="mt-2 mb-0 text-[13px] leading-[1.7] text-[#b42318]" role="alert">
      送信に失敗しました。時間をおいて再度お試しいただくか、メール(takumi.nakamura.by@gmail.com)でご連絡ください。
    </p>
  );
}

/** スポンサー申し込み専用フォーム(口数・名前掲載の希望つき) */
export function SponsorApplyForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [units, setUnits] = useState("1");
  const [optOut, setOptOut] = useState(false);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<SubmitState>("idle");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state === "sending" || reportBlank(event.currentTarget)) return;

    const subject = "レガッタナビ スポンサー申し込み";
    if (!FORMSPREE_ID) {
      openMailFallback(subject, [
        `お名前: ${name.trim()}`,
        `メール: ${email.trim()}`,
        `口数: ${units}口(年${Number(units) * 5000}円)`,
        `お名前の掲載: ${optOut ? "希望しない" : "希望する"}`,
        "",
        "メッセージ:",
        message.trim() || "なし"
      ]);
      return;
    }

    setState("sending");
    try {
      await postToFormspree({
        _subject: subject,
        type: "sponsor_apply",
        name: name.trim(),
        email: email.trim(),
        units: `${units}口(年${Number(units) * 5000}円)`,
        listing: optOut ? "希望しない" : "希望する",
        message: message.trim()
      });
      setState("sent");
    } catch {
      setState("error");
    }
  };

  if (state === "sent") {
    return (
      <SentMessage>
        お申し込みありがとうございます。内容を確認のうえ、お支払い方法などをメールでご連絡します。
      </SentMessage>
    );
  }

  return (
    <form className={lpContactForm} onSubmit={handleSubmit}>
      <div className={lpContactGrid}>
        <label className={lpContactLabel}>
          <RequiredLabel>お名前</RequiredLabel>
          <input className={lpContactInput} name="name" value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
        <label className={lpContactLabel}>
          <RequiredLabel>メールアドレス</RequiredLabel>
          <input className={lpContactInput} type="email" name="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
      </div>
      <label className={lpContactLabel}>
        口数（一口 年5,000円）
        <select className={lpContactSelect} name="units" value={units} onChange={(event) => setUnits(event.target.value)}>
          {Array.from({ length: 10 }, (_, i) => `${i + 1}`).map((n) => (
            <option key={n} value={n}>
              {n}口（年{new Intl.NumberFormat("ja-JP").format(Number(n) * 5000)}円）
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-[13px] font-medium text-rn-text">
        <input
          type="checkbox"
          name="listingOptOut"
          checked={optOut}
          onChange={(event) => setOptOut(event.target.checked)}
          className="h-4 w-4 shrink-0 accent-rn-primary"
        />
        サイトへのお名前の掲載を希望しない
      </label>
      <label className={lpContactLabel}>
        メッセージ（任意）
        <textarea className={lpContactTextarea} name="message" value={message} onChange={(event) => setMessage(event.target.value)} rows={4} />
      </label>
      {state === "error" && <ErrorMessage />}
      <div className={lpContactActions}>
        <Button
          type="submit"
          disabled={state === "sending"}
          data-ga-event="sponsor_inquiry_click"
          data-ga-label="sponsor_apply_form_submit"
          data-ga-location="/sponsor"
        >
          {state === "sending" ? "送信中..." : "申し込む"}
        </Button>
      </div>
    </form>
  );
}

/** 汎用のお問い合わせフォーム(/contact) */
export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<SubmitState>("idle");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state === "sending" || reportBlank(event.currentTarget)) return;

    const subject = "レガッタナビ お問い合わせ";
    if (!FORMSPREE_ID) {
      openMailFallback(subject, [
        `お名前: ${name.trim()}`,
        `メール: ${email.trim()}`,
        "",
        "お問い合わせ内容:",
        message.trim()
      ]);
      return;
    }

    setState("sending");
    try {
      await postToFormspree({
        _subject: subject,
        type: "contact",
        name: name.trim(),
        email: email.trim(),
        message: message.trim()
      });
      setState("sent");
    } catch {
      setState("error");
    }
  };

  if (state === "sent") {
    return <SentMessage>お問い合わせを送信しました。内容を確認のうえ、メールでご連絡します。</SentMessage>;
  }

  return (
    <form className={lpContactForm} onSubmit={handleSubmit}>
      <div className={lpContactGrid}>
        <label className={lpContactLabel}>
          <RequiredLabel>お名前</RequiredLabel>
          <input className={lpContactInput} name="name" value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
        <label className={lpContactLabel}>
          <RequiredLabel>メールアドレス</RequiredLabel>
          <input className={lpContactInput} type="email" name="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
      </div>
      <label className={lpContactLabel}>
        <RequiredLabel>お問い合わせ内容</RequiredLabel>
        <textarea className={lpContactTextarea} name="message" value={message} onChange={(event) => setMessage(event.target.value)} rows={6} required />
      </label>
      {state === "error" && <ErrorMessage />}
      <div className={lpContactActions}>
        <Button
          type="submit"
          disabled={state === "sending"}
          data-ga-event="contact_click"
          data-ga-label="contact_form_submit"
          data-ga-location="/contact"
        >
          {state === "sending" ? "送信中..." : "送信する"}
        </Button>
      </div>
    </form>
  );
}
