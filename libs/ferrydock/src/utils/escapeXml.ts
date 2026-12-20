export type EscapeXmlArgs = {
  text: string;
};

// File names go into SVG text; `&` or `<` in them must not break the markup.
export const escapeXml = ({ text }: EscapeXmlArgs) => {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
};
