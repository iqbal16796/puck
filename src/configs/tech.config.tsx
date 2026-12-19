import type { Config } from "@measured/puck";
import {
  TechHero,
  TechFeatures,
  TechSocialProof,
  TechPricing,
  TechCTA,
  type TechHeroProps,
  type TechFeaturesProps,
  type TechSocialProofProps,
  type TechPricingProps,
  type TechCTAProps,
} from "../blocks/TechBlocks";

type Props = {
  TechHero: TechHeroProps;
  TechFeatures: TechFeaturesProps;
  TechSocialProof: TechSocialProofProps;
  TechPricing: TechPricingProps;
  TechCTA: TechCTAProps;
};

export const techConfig: Config<Props> = {
  components: {
    TechHero: {
      fields: {
        badge: { type: "text" },
        headline: { type: "text" },
        subheadline: { type: "textarea" },
        primaryCta: { type: "text" },
        secondaryCta: { type: "text" },
      },
      defaultProps: {
        badge: "v2.0 Now Live",
        headline: "Ship faster with an intelligent workflow engine",
        subheadline:
          "Automate repetitive operations, unify team analytics, and deploy production workflows in minutes.",
        primaryCta: "Start free trial",
        secondaryCta: "Explore features",
      },
      render: ({ puck, ...props }) => <TechHero {...props} />,
    },
    TechFeatures: {
      fields: {
        title: { type: "text" },
        subtitle: { type: "textarea" },
        features: {
          type: "array",
          arrayFields: {
            title: { type: "text" },
            description: { type: "textarea" },
            icon: {
              type: "select",
              options: [
                { label: "Zap", value: "Zap" },
                { label: "ShieldCheck", value: "ShieldCheck" },
                { label: "Layers", value: "Layers" },
              ],
            },
          },
          getItemSummary: (item) => item.title || "Feature",
        },
      },
      defaultProps: {
        title: "Built for modern product teams",
        subtitle: "Everything you need to move from idea to production without friction.",
        features: [
          {
            title: "Instant Automation",
            description: "Trigger multi-step pipelines across your stack in under 50ms.",
            icon: "Zap",
          },
          {
            title: "Enterprise Security",
            description: "SOC2-ready audit logs, SSO, and granular role-based permissions.",
            icon: "ShieldCheck",
          },
          {
            title: "Modular SDK",
            description: "Drop-in TypeScript primitives that fit cleanly into your codebase.",
            icon: "Layers",
          },
        ],
      },
      render: ({ puck, ...props }) => <TechFeatures {...props} />,
    },
    TechSocialProof: {
      fields: {
        eyebrow: { type: "text" },
        logos: {
          type: "array",
          arrayFields: { value: { type: "text" } },
        } as any,
        quote: { type: "textarea" },
        author: { type: "text" },
      },
      resolveData: (data) => ({
        ...data,
        props: {
          ...data.props,
          logos: ((data.props as any).logos || []).map((l: any) => l?.value || l),
        },
      }),
      defaultProps: {
        eyebrow: "Trusted by high-velocity engineering teams",
        logos: ["Acme Cloud", "LinearLabs", "Northstar", "Veloce", "QuantumDB"] as any,
        quote:
          "Replacing our internal scripts cut deployment overhead by 70% in the very first week.",
        author: "Elena Rostova — VP Engineering, Northstar",
      },
      render: ({ puck, ...props }) => <TechSocialProof {...props} />,
    },
    TechPricing: {
      fields: {
        title: { type: "text" },
        subtitle: { type: "text" },
        plans: {
          type: "array",
          arrayFields: {
            name: { type: "text" },
            monthlyPrice: { type: "text" },
            annualPrice: { type: "text" },
            description: { type: "text" },
            features: {
              type: "array",
              arrayFields: { value: { type: "text" } },
            } as any,
            isPopular: {
              type: "radio",
              options: [
                { label: "Standard", value: false },
                { label: "Popular", value: true },
              ],
            },
            ctaText: { type: "text" },
          },
          getItemSummary: (item) => item.name || "Plan",
        },
      },
      resolveData: (data) => ({
        ...data,
        props: {
          ...data.props,
          plans: (data.props.plans || []).map((plan: any) => ({
            ...plan,
            features: (plan.features || []).map((f: any) => f?.value || f),
          })),
        },
      }),
      defaultProps: {
        title: "Simple, predictable pricing",
        subtitle: "Start free and upgrade as your team scales.",
        plans: [
          {
            name: "Starter",
            monthlyPrice: "$0",
            annualPrice: "$0",
            description: "For side projects and early prototypes.",
            features: ["Up to 3 projects", "10,000 monthly runs", "Community support"],
            isPopular: false,
            ctaText: "Get started",
          },
          {
            name: "Pro",
            monthlyPrice: "$49",
            annualPrice: "$39",
            description: "For growing teams shipping daily.",
            features: ["Unlimited projects", "500,000 monthly runs", "Priority support", "SSO & roles"],
            isPopular: true,
            ctaText: "Start 14-day trial",
          },
          {
            name: "Enterprise",
            monthlyPrice: "$199",
            annualPrice: "$159",
            description: "Dedicated infrastructure and custom SLAs.",
            features: ["Unlimited runs", "Dedicated VPC", "24/7 phone & Slack SLA"],
            isPopular: false,
            ctaText: "Contact sales",
          },
        ],
      },
      render: ({ puck, ...props }) => <TechPricing {...props} />,
    },
    TechCTA: {
      fields: {
        title: { type: "text" },
        subtitle: { type: "textarea" },
        buttonText: { type: "text" },
      },
      defaultProps: {
        title: "Ready to launch?",
        subtitle: "Get early access and a guided onboarding session with our team.",
        buttonText: "Request access",
      },
      render: ({ puck, ...props }) => <TechCTA {...props} />,
    },
  },
};

export const defaultData = {
  root: {},
  content: [
    { type: "TechHero", props: { id: "TechHero-default" } },
    { type: "TechFeatures", props: { id: "TechFeatures-default" } },
    { type: "TechSocialProof", props: { id: "TechSocialProof-default" } },
    { type: "TechPricing", props: { id: "TechPricing-default" } },
    { type: "TechCTA", props: { id: "TechCTA-default" } },
  ],
};
