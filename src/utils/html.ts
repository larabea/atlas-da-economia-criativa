/** Escapa todo o HTML do texto da dica e reativa apenas <b>, </b> e <br/> (sem atributos). */
export function safeTip(html: string): string {
  const esc = html.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  return esc.replace(/&lt;(\/?)b&gt;/g, "<$1b>").replace(/&lt;br\s*\/?&gt;/g, "<br/>");
}
