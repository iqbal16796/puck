import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Render, type Data } from "@measured/puck";
import { templateConfigs, templateData } from "@/configs";
import { MagicSiteRenderer } from "@/components/MagicSiteRenderer";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

function withDefaultProps(data: Data, config: any): Data {
  const anyData = data as any;
  const mapItems = (items: any[] = []) =>
    items.map((item: any) => ({
      ...item,
      props: { ...(config.components?.[item.type]?.defaultProps ?? {}), ...item.props },
    }));

  const zones: Record<string, any[]> = {};
  if (anyData.zones && typeof anyData.zones === "object") {
    for (const [k, v] of Object.entries(anyData.zones)) {
      zones[k] = Array.isArray(v) ? mapItems(v) : [];
    }
  }

  return {
    ...anyData,
    content: mapItems(anyData.content ?? []),
    root: {
      ...anyData.root,
      props: { ...(config.root?.defaultProps ?? {}), ...anyData.root?.props },
    },
    ...(Object.keys(zones).length > 0 ? { zones } : {}),
  } as Data;
}

async function resolveTemplateData(data: Data, config: any): Promise<Data> {
  const merged = withDefaultProps(data, config) as any;
  const resolveList = async (items: any[] = []) =>
    Promise.all(
      items.map(async (item: any) => {
        const comp = config.components?.[item.type];
        if (typeof comp?.resolveData === "function") {
          const res = await comp.resolveData(item, { changed: {}, lastData: null, metadata: {} });
          return { ...item, ...(res ?? {}), props: { ...item.props, ...(res?.props ?? {}) } };
        }
        return item;
      })
    );

  merged.content = await resolveList(merged.content ?? []);
  if (merged.zones) {
    for (const key of Object.keys(merged.zones)) {
      merged.zones[key] = await resolveList(merged.zones[key]);
    }
  }
  return merged as Data;
}

export default async function TemplatePreviewPage({
  params,
}: {
  params: Promise<{ templateId: string }>;
}) {
  const { templateId } = await params;
  const config = templateConfigs[templateId];
  const rawData = templateData[templateId];

  if (!config || !rawData) {
    notFound();
  }

  const data = await resolveTemplateData(rawData, config);

  return (
    <MagicSiteRenderer templateId={templateId} puckData={data}>
      <Render config={config} data={data} />
    </MagicSiteRenderer>
  );
}
