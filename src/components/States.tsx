import { useRouter } from "@tanstack/react-router";

export function Loading({ text = "Carregando..." }: { text?: string }) {
  return (
    <div role="status" className="flex items-center gap-3 py-8 text-lg">
      <span className="size-6 animate-spin rounded-full border-4 border-muted border-t-primary" aria-hidden />
      {text}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  const router = useRouter();
  return (
    <div className="space-y-4 py-6">
      <p className="text-lg">Não deu para carregar. Confira sua internet e tente de novo.</p>
      <button
        type="button"
        onClick={() => (onRetry ? onRetry() : router.invalidate())}
        className="flex min-h-[60px] w-full items-center justify-center rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground"
      >
        Tentar de novo
      </button>
    </div>
  );
}
