export default function Carregando() {
  const bloco = "bg-muted animate-pulse rounded-xl motion-reduce:animate-none";
  return (
    <div className="space-y-5" role="status" aria-label="Carregando a visão geral">
      <div className={`${bloco} h-14 max-w-md`} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={`${bloco} h-24`} />
        ))}
      </div>
      <div className={`${bloco} h-80`} />
    </div>
  );
}
