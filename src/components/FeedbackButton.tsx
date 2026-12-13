"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { isCoreDbSignalEnabled, sendCoreDbSignal } from "@/lib/coreDbSignal";

type FeedbackState = "idle" | "sending" | "sent" | "error" | "personal-data";

const CONTACT_DETAILS_PATTERN = /\b[\w.+-]+@[\w.-]+\.[A-Z]{2,}\b|(?:\+?\d[\d\s().-]{6,}\d)/i;

export function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<FeedbackState>("idle");
  const enabled = isCoreDbSignalEnabled();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const summary = message.trim();
    if (!enabled || !summary) return;

    if (CONTACT_DETAILS_PATTERN.test(summary)) {
      setStatus("personal-data");
      return;
    }

    setStatus("sending");
    const sent = await sendCoreDbSignal({
      kind: "feedback",
      summary,
      data: { source: "feedback_button" },
    });

    if (sent) {
      setMessage("");
      setStatus("sent");
    } else {
      setStatus("error");
    }
  };

  return (
    <div className="mt-4">
      <Button
        type="button"
        variant="outline"
        aria-expanded={open}
        aria-controls="feedback-form"
        onClick={() => setOpen((value) => !value)}
        className="min-h-11 border-blue-400/60 bg-blue-700/30 text-white hover:bg-blue-600/40 hover:text-white"
      >
        ¿Ideas o fallas?
      </Button>

      {open && (
        <form
          id="feedback-form"
          onSubmit={handleSubmit}
          className="mx-auto mt-3 max-w-lg rounded-lg border border-blue-400/30 bg-slate-950/80 p-4 text-left"
        >
          <label htmlFor="feedback-message" className="mb-2 block text-sm text-blue-100">
            ¿Qué podríamos mejorar o qué falló?
          </label>
          <textarea
            id="feedback-message"
            disabled={status === "sending"}
            required
            maxLength={500}
            rows={3}
            value={message}
            onChange={(event) => {
              setMessage(event.target.value);
              setStatus("idle");
            }}
            className="w-full rounded-md border border-blue-400/30 bg-slate-900 p-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder="Tu comentario (máximo 500 caracteres)"
          />
          <p className="mt-2 text-xs text-slate-300">
            Es anónimo. No incluyas tu nombre, correo, teléfono ni otros datos personales.
          </p>
          {!enabled && (
            <p role="status" className="mt-2 text-sm text-amber-200">
              El envío de comentarios está apagado en esta vista.
            </p>
          )}
          <Button
            type="submit"
            disabled={!enabled || status === "sending" || !message.trim()}
            className="mt-3 min-h-10"
          >
            {status === "sending" ? "Enviando…" : "Enviar"}
          </Button>
          <p role="status" aria-live="polite" className="mt-2 min-h-5 text-sm text-blue-100">
            {status === "sent" && "Gracias por ayudarnos a mejorar."}
            {status === "error" && "No se pudo enviar. Inténtalo más tarde."}
            {status === "personal-data" && "Elimina correos o teléfonos antes de enviar."}
          </p>
        </form>
      )}
    </div>
  );
}
