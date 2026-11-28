export function EmConstrucao({ fase }: { fase: number }) {
  return (
    <p className="bg-muted text-muted-foreground mt-6 rounded-lg p-6 text-sm">
      Esta tela será construída na Fase {fase}.
    </p>
  );
}
