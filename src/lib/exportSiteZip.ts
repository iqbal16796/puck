"use client";

import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import JSZip from "jszip";
import { Render, type Data } from "@measured/puck";
import { getTemplateConfig } from "@/configs";

export async function downloadSiteZip({
  siteId,
  templateId,
  puckData,
}: {
  siteId: string;
  templateId: string;
  puckData: Data;
}) {
  const config = getTemplateConfig(templateId, puckData);

  const container = document.createElement("div");
  const root = createRoot(container);
  flushSync(() => {
    root.render(React.createElement(Render, { config, data: puckData }));
  });
  const bodyHtml = container.innerHTML;
  root.unmount();

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${siteId}</title>
<script src="https://cdn.tailwindcss.com"></script>
</head>
<body>
${bodyHtml}
</body>
</html>
`;

  const readme = `Static export of "${siteId}"

- Structural HTML/CSS only. Hover/scroll animations from the visual editor
  need the original React bundle and won't replay here — text, images, and
  layout are all preserved.
- Styling loads Tailwind's CDN script at runtime, so index.html needs an
  internet connection when opened. Swap that <script> tag for your own
  compiled Tailwind CSS file to remove that dependency.
- To use: open index.html directly, or upload this folder to any static
  host (Netlify, GitHub Pages, S3, Cloudflare Pages, etc.) to self-host.
`;

  const zip = new JSZip();
  zip.file("index.html", html);
  zip.file("README.txt", readme);
  const blob = await zip.generateAsync({ type: "blob" });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${siteId}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
