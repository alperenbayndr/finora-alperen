import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useError, useText } from "../../components/ui";
import { Panel } from "../../components/workspace";
import { assistantService } from "../../services/assistant";

export function Assistant() {
  const { t, tr } = useText();
  const error = useError();
  const [question, setQuestion] = useState("");
  const request = useMutation<{ answer: string }, Error, string>({
    mutationFn: (text) =>
      assistantService.ask({ question: text, language: tr ? "tr" : "en" }),
  });
  return (
    <Panel title={t("Finora assistant", "Finora asistanı")}>
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!request.isPending && question.trim())
            request.mutate(question.trim());
        }}
      >
        <label>
          {t(
            "Ask about budgeting, saving, or markets",
            "Bütçe, birikim veya piyasalar hakkında sor",
          )}
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={800}
            rows={3}
            required
            aria-describedby="assistant-disclosure"
          />
        </label>
        <small id="assistant-disclosure">
          {t(
            "OpenRouter processes your question. Leave out personal details. Answers are for financial education.",
            "Sorunu OpenRouter işler. Kişisel bilgilerini paylaşma. Yanıtlar finansal eğitim amaçlıdır.",
          )}
        </small>
        <button
          className="primary"
          disabled={request.isPending || !question.trim()}
        >
          {request.isPending
            ? t("Asking…", "Yanıt bekleniyor…")
            : t("Ask", "Sor")}
        </button>
      </form>
      {request.isError && <p role="alert">{error(request.error)}</p>}
      {request.data && (
        <p
          role="status"
          style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
        >
          {request.data.answer}
        </p>
      )}
    </Panel>
  );
}
