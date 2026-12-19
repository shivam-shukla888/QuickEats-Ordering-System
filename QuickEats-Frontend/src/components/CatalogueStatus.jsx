export default function CatalogueStatus({status, retry}) {
  if (status==='live') return null;
  return <p className="my-3 text-sm text-stone-600" role="status">
    {status==='connecting' ? 'Preview menu · Connecting for live prices…' :
      <>Preview menu · Ordering unavailable. <button className="underline" onClick={retry}>Reconnect</button></>}
  </p>;
}
