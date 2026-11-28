/** Título em duas cores, fechado pelo ponto quadrado turquesa. */
export function TituloPagina({
  principal,
  complemento,
}: {
  principal: string;
  complemento?: string;
}) {
  return (
    <h1 className="text-2xl font-bold tracking-tight text-balance md:text-3xl">
      {principal}
      {complemento ? <span className="text-muted-foreground"> {complemento}</span> : null}
      <span aria-hidden="true" className="bg-turquesa ml-1 inline-block size-2" />
    </h1>
  );
}
